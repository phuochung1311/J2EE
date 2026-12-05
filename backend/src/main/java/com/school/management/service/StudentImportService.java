package com.school.management.service;

import com.school.management.dto.student.ImportResult;
import com.school.management.dto.student.StudentRequest;
import com.school.management.entity.Gender;
import com.school.management.entity.SchoolClass;
import com.school.management.entity.Student;
import com.school.management.exception.ApiException;
import com.school.management.repository.SchoolClassRepository;
import com.school.management.repository.StudentRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Nhập danh sách học sinh từ Excel (.xlsx) bằng Apache POI.
 * Dòng hợp lệ được thêm, dòng lỗi được bỏ qua và báo lại kèm số dòng.
 */
@Service
@RequiredArgsConstructor
public class StudentImportService {

    static final String[] HEADERS = {"Mã HS", "Họ và tên (*)", "Giới tính", "Ngày sinh", "Số điện thoại", "Email",
            "Địa chỉ", "Lớp"};
    private static final int MAX_ROWS = 2000;
    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ofPattern("d-M-uuuu").withResolverStyle(ResolverStyle.STRICT),
            DateTimeFormatter.ISO_LOCAL_DATE);

    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final StudentCodeGenerator codeGenerator;
    private final Validator validator;

    /** File mẫu để người dùng điền. */
    public byte[] template() {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("HocSinh");
            CellStyle head = wb.createCellStyle();
            Font bold = wb.createFont();
            bold.setBold(true);
            bold.setColor(IndexedColors.WHITE.getIndex());
            head.setFont(bold);
            head.setFillForegroundColor(IndexedColors.ROYAL_BLUE.getIndex());
            head.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            CellStyle text = wb.createCellStyle();
            text.setDataFormat(wb.createDataFormat().getFormat("@"));

            Row header = sheet.createRow(0);
            for (int i = 0; i < HEADERS.length; i++) {
                Cell c = header.createCell(i);
                c.setCellValue(HEADERS[i]);
                c.setCellStyle(head);
                sheet.setDefaultColumnStyle(i, text);
            }
            String[][] samples = {
                    {"", "Nguyễn Văn An", "Nam", "15/03/2010", "0912345678", "an.nguyen@example.com", "12 Lê Lợi, Q.1, TP.HCM", "10A1"},
                    {"", "Trần Thị Bình", "Nữ", "02/09/2010", "", "", "", ""},
            };
            for (int r = 0; r < samples.length; r++) {
                Row row = sheet.createRow(r + 1);
                for (int i = 0; i < samples[r].length; i++) {
                    Cell c = row.createCell(i);
                    c.setCellValue(samples[r][i]);
                    c.setCellStyle(text);
                }
            }
            int[] widths = {12, 26, 10, 13, 15, 28, 34, 8};
            for (int i = 0; i < widths.length; i++) {
                sheet.setColumnWidth(i, widths[i] * 256);
            }
            sheet.createFreezePane(0, 1);

            Sheet guide = wb.createSheet("HuongDan");
            String[] lines = {
                    "Hướng dẫn nhập danh sách học sinh",
                    "- Mỗi dòng là một học sinh, bắt đầu từ dòng 2 của sheet HocSinh. Xóa 2 dòng mẫu trước khi nhập.",
                    "- Mã HS: để trống thì hệ thống tự sinh (HS0301, HS0302...).",
                    "- Họ và tên: bắt buộc.",
                    "- Giới tính: Nam hoặc Nữ (có thể để trống).",
                    "- Ngày sinh: dạng ngày/tháng/năm, ví dụ 15/03/2010.",
                    "- Số điện thoại: bắt đầu bằng 0, 10-11 chữ số.",
                    "- Lớp: tên lớp đã có trong hệ thống (ví dụ 10A1). Để trống nếu chưa phân lớp.",
                    "- Dòng nào lỗi sẽ được bỏ qua và báo lại, các dòng đúng vẫn được thêm.",
            };
            for (int i = 0; i < lines.length; i++) {
                guide.createRow(i).createCell(0).setCellValue(lines[i]);
            }
            guide.setColumnWidth(0, 100 * 256);
            wb.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Không tạo được file mẫu", e);
        }
    }

    @Transactional
    public ImportResult importFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Vui lòng chọn file Excel");
        }
        String name = Optional.ofNullable(file.getOriginalFilename()).orElse("").toLowerCase();
        if (!name.endsWith(".xlsx")) {
            throw ApiException.badRequest("Chỉ hỗ trợ file .xlsx (Excel 2007 trở lên)");
        }
        try (InputStream in = file.getInputStream(); Workbook wb = WorkbookFactory.create(in)) {
            return importSheet(wb.getSheetAt(0));
        } catch (IOException | RuntimeException e) {
            if (e instanceof ApiException api) {
                throw api;
            }
            throw ApiException.badRequest("Không đọc được file Excel. Hãy dùng đúng file mẫu.");
        }
    }

    private ImportResult importSheet(Sheet sheet) {
        DataFormatter fmt = new DataFormatter();
        Map<String, SchoolClass> classes = classRepository.findAll().stream()
                .collect(Collectors.toMap(c -> c.getName().toUpperCase(), c -> c));
        Set<String> codesInFile = new HashSet<>();
        int nextNumber = codeGenerator.currentMax() + 1;

        List<ImportResult.RowError> errors = new ArrayList<>();
        List<Student> toSave = new ArrayList<>();
        int total = 0;

        for (int r = 1; r <= sheet.getLastRowNum(); r++) {
            Row row = sheet.getRow(r);
            if (row == null || isBlankRow(row, fmt)) {
                continue;
            }
            total++;
            if (total > MAX_ROWS) {
                throw ApiException.badRequest("Mỗi lần chỉ nhập tối đa " + MAX_ROWS + " học sinh");
            }
            int excelRow = r + 1;
            List<String> rowErrors = new ArrayList<>();

            String code = str(row, 0, fmt).toUpperCase();
            String fullName = str(row, 1, fmt);
            Gender gender = parseGender(str(row, 2, fmt), rowErrors);
            LocalDate dob = parseDate(row.getCell(3), fmt, rowErrors);
            String phone = normalizePhone(str(row, 4, fmt));
            String email = str(row, 5, fmt);
            String address = str(row, 6, fmt);
            String className = str(row, 7, fmt).toUpperCase();

            SchoolClass cls = null;
            if (!className.isEmpty()) {
                cls = classes.get(className);
                if (cls == null) {
                    rowErrors.add("Lớp '" + className + "' không tồn tại");
                }
            }
            var req = new StudentRequest(code, fullName, gender, dob, phone, email, address, null, null);
            for (ConstraintViolation<StudentRequest> v : validator.validate(req)) {
                rowErrors.add(v.getMessage());
            }
            if (!code.isEmpty()) {
                if (!codesInFile.add(code)) {
                    rowErrors.add("Mã '" + code + "' bị trùng trong file");
                } else if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
                    rowErrors.add("Mã '" + code + "' đã tồn tại trong hệ thống");
                }
            }
            if (!rowErrors.isEmpty()) {
                errors.add(new ImportResult.RowError(excelRow, String.join("; ", rowErrors)));
                continue;
            }
            if (code.isEmpty()) {
                do {
                    code = StudentCodeGenerator.format(nextNumber++);
                } while (codesInFile.contains(code));
                codesInFile.add(code);
            }
            toSave.add(Student.builder()
                    .studentCode(code)
                    .fullName(fullName.trim())
                    .gender(gender)
                    .dob(dob)
                    .phone(phone.isEmpty() ? null : phone)
                    .email(email.isEmpty() ? null : email.toLowerCase())
                    .address(address.isEmpty() ? null : address)
                    .schoolClass(cls)
                    .build());
        }
        if (total == 0) {
            throw ApiException.badRequest("File không có dòng dữ liệu nào");
        }
        studentRepository.saveAll(toSave);
        return new ImportResult(total, toSave.size(), errors);
    }

    private static boolean isBlankRow(Row row, DataFormatter fmt) {
        for (int i = 0; i < HEADERS.length; i++) {
            if (!str(row, i, fmt).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    private static String str(Row row, int col, DataFormatter fmt) {
        Cell c = row.getCell(col);
        return c == null ? "" : fmt.formatCellValue(c).trim();
    }

    private static Gender parseGender(String raw, List<String> errors) {
        if (raw.isEmpty()) {
            return null;
        }
        String v = Normalizer.normalize(raw, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase();
        return switch (v) {
            case "nam", "male", "m" -> Gender.MALE;
            case "nu", "female", "f" -> Gender.FEMALE;
            default -> {
                errors.add("Giới tính '" + raw + "' không hợp lệ (Nam/Nữ)");
                yield null;
            }
        };
    }

    private static LocalDate parseDate(Cell cell, DataFormatter fmt, List<String> errors) {
        if (cell == null) {
            return null;
        }
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return cell.getLocalDateTimeCellValue().toLocalDate();
        }
        String raw = fmt.formatCellValue(cell).trim();
        if (raw.isEmpty()) {
            return null;
        }
        for (DateTimeFormatter f : DATE_FORMATS) {
            try {
                return LocalDate.parse(raw, f);
            } catch (DateTimeParseException ignored) {
                // thử định dạng tiếp theo
            }
        }
        errors.add("Ngày sinh '" + raw + "' không đúng dạng ngày/tháng/năm");
        return null;
    }

    /** Excel hay làm mất số 0 đầu khi ô là số: 912345678 -> 0912345678. */
    private static String normalizePhone(String raw) {
        String v = raw.replaceAll("[\\s.\\-]", "");
        if (v.matches("\\d{9,10}") && !v.startsWith("0")) {
            v = "0" + v;
        }
        return v;
    }
}
