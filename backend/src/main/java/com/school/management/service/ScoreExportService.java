package com.school.management.service;

import com.school.management.config.AppProperties;
import com.school.management.dto.score.ClassSummaryDto;
import com.school.management.dto.score.ScoreRowDto;
import com.school.management.dto.subject.SubjectDto;
import com.school.management.entity.ScoreType;
import com.school.management.i18n.Messages;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Xuất bảng điểm lớp ra Excel: sheet tổng hợp + mỗi môn 1 sheet.
 * Tiêu đề cột, xếp loại, trạng thái theo ngôn ngữ của người dùng (Accept-Language); tên môn, tên lớp là dữ liệu nên giữ nguyên.
 */
@Service
@RequiredArgsConstructor
public class ScoreExportService {

    private final ScoreService scoreService;
    private final AppProperties appProperties;

    public record ExportFile(String filename, byte[] content) {
    }

    @Transactional(readOnly = true)
    public ExportFile export(Integer classId) {
        ClassSummaryDto summary = scoreService.summary(classId);
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Styles st = new Styles(wb);

            // ---- Sheet tổng hợp
            Sheet sheet = wb.createSheet(Messages.get("export.summarySheet"));
            List<String> headers = baseHeaders();
            summary.subjects().forEach(s -> headers.add(s.name()));
            headers.add(Messages.get("export.semesterAvg"));
            headers.add(Messages.get("export.ranking"));
            int r = title(sheet, st, Messages.get("export.summaryTitle", summary.className()), headers.size());
            header(sheet.createRow(r++), headers, st);
            int i = 1;
            for (ClassSummaryDto.Row row : summary.rows()) {
                Row x = sheet.createRow(r++);
                int col = 0;
                number(x, col++, BigDecimal.valueOf(i++), st.cell);
                text(x, col++, row.studentCode(), st.cell);
                text(x, col++, row.fullName() + note(row.status().name()), st.cell);
                for (SubjectDto subject : summary.subjects()) {
                    number(x, col++, row.averages().get(subject.id()), st.number);
                }
                number(x, col++, row.semesterAverage(), st.numberBold);
                text(x, col, Ranking.localize(row.ranking()), st.cell);
            }
            sheet.setColumnWidth(0, 6 * 256);
            sheet.setColumnWidth(1, 10 * 256);
            sheet.setColumnWidth(2, 28 * 256);
            for (int c = 3; c < headers.size(); c++) {
                sheet.setColumnWidth(c, 11 * 256);
            }
            sheet.createFreezePane(3, 3);

            // ---- Mỗi môn 1 sheet
            for (SubjectDto subject : summary.subjects()) {
                var sh = scoreService.sheet(classId, subject.id());
                Sheet s = wb.createSheet(safeSheetName(subject.name()));
                List<String> h = baseHeaders();
                for (ScoreType t : ScoreType.values()) {
                    h.add(Messages.get("scoreType." + t.name()) + " (x" + t.getWeight() + ")");
                }
                h.add(Messages.get("export.subjectAvg"));
                int rr = title(s, st, Messages.get("export.subjectTitle", subject.name().toUpperCase(), summary.className()), h.size());
                header(s.createRow(rr++), h, st);
                int n = 1;
                for (ScoreRowDto row : sh.rows()) {
                    Row x = s.createRow(rr++);
                    int col = 0;
                    number(x, col++, BigDecimal.valueOf(n++), st.cell);
                    text(x, col++, row.studentCode(), st.cell);
                    text(x, col++, row.fullName() + note(row.status().name()), st.cell);
                    for (ScoreType t : ScoreType.values()) {
                        number(x, col++, row.scores().get(t), st.number);
                    }
                    number(x, col, row.average(), st.numberBold);
                }
                s.setColumnWidth(0, 6 * 256);
                s.setColumnWidth(1, 10 * 256);
                s.setColumnWidth(2, 28 * 256);
                for (int c = 3; c < h.size(); c++) {
                    s.setColumnWidth(c, 13 * 256);
                }
                s.createFreezePane(3, 3);
            }
            wb.write(out);
            return new ExportFile("bang-diem-" + summary.className() + ".xlsx", out.toByteArray());
        } catch (IOException e) {
            throw new IllegalStateException("Không tạo được file Excel", e);
        }
    }

    private int title(Sheet sheet, Styles st, String text, int width) {
        Row t = sheet.createRow(0);
        Cell c = t.createCell(0);
        c.setCellValue(text);
        c.setCellStyle(st.title);
        sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, width - 1));
        Row sub = sheet.createRow(1);
        sub.createCell(0).setCellValue(appProperties.semesterName());
        sheet.addMergedRegion(new CellRangeAddress(1, 1, 0, width - 1));
        return 2;
    }

    private static void header(Row row, List<String> headers, Styles st) {
        for (int i = 0; i < headers.size(); i++) {
            text(row, i, headers.get(i), st.header);
        }
    }

    private static void text(Row row, int col, String value, CellStyle style) {
        Cell c = row.createCell(col);
        c.setCellValue(value == null ? "" : value);
        c.setCellStyle(style);
    }

    private static void number(Row row, int col, BigDecimal value, CellStyle style) {
        Cell c = row.createCell(col);
        if (value != null) {
            c.setCellValue(value.doubleValue());
        }
        c.setCellStyle(style);
    }

    private static List<String> baseHeaders() {
        return new ArrayList<>(List.of(Messages.get("export.no"), Messages.get("export.studentCode"),
                Messages.get("export.fullName")));
    }

    /** Ghi chú sau tên học sinh không còn đang học, ví dụ " (thôi học)". */
    private static String note(String status) {
        return switch (status) {
            case "SUSPENDED", "DROPPED", "TRANSFERRED" -> Messages.get("export.status." + status);
            default -> "";
        };
    }

    /** Tên sheet Excel tối đa 31 ký tự và không chứa \\ / ? * [ ] : */
    private static String safeSheetName(String name) {
        String clean = name.replaceAll("[\\\\/?*\\[\\]:]", " ").trim();
        return clean.length() > 31 ? clean.substring(0, 31) : clean;
    }

    private static final class Styles {
        final CellStyle title;
        final CellStyle header;
        final CellStyle cell;
        final CellStyle number;
        final CellStyle numberBold;

        Styles(Workbook wb) {
            Font big = wb.createFont();
            big.setBold(true);
            big.setFontHeightInPoints((short) 14);
            title = wb.createCellStyle();
            title.setFont(big);
            title.setAlignment(HorizontalAlignment.CENTER);

            Font bold = wb.createFont();
            bold.setBold(true);
            header = bordered(wb);
            header.setFont(bold);
            header.setAlignment(HorizontalAlignment.CENTER);
            header.setVerticalAlignment(VerticalAlignment.CENTER);
            header.setWrapText(true);
            header.setFillForegroundColor(IndexedColors.PALE_BLUE.getIndex());
            header.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            cell = bordered(wb);
            short fmt = wb.createDataFormat().getFormat("0.00");
            number = bordered(wb);
            number.setDataFormat(fmt);
            number.setAlignment(HorizontalAlignment.CENTER);
            numberBold = bordered(wb);
            numberBold.setDataFormat(fmt);
            numberBold.setAlignment(HorizontalAlignment.CENTER);
            numberBold.setFont(bold);
        }

        private static CellStyle bordered(Workbook wb) {
            CellStyle s = wb.createCellStyle();
            s.setBorderBottom(BorderStyle.THIN);
            s.setBorderTop(BorderStyle.THIN);
            s.setBorderLeft(BorderStyle.THIN);
            s.setBorderRight(BorderStyle.THIN);
            return s;
        }
    }
}
