"""Sinh database/seed.sql tu du lieu cua do an Swing cu (dbschool.sql).

Chay:  python database/tools/generate_seed.py

- Giu lai: 30 lop, 12 mon, 300 hoc sinh, 30 GVCN, diem HK1 2025-2026.
- Ten nguoi la ten mau sinh ngau nhien (co dinh theo seed) thay cho "Hoc Sinh 10".
- Tai khoan mau khong co mat khau trong SQL (password_hash NULL). Backend tu dat mat khau
  mac dinh 123456 (BCrypt) khi khoi dong, xem config/InitialPasswordSetter.java.
"""
import os, random, re, sys
from datetime import date, datetime, timedelta


ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OLD_DUMP = os.path.join(ROOT, 'src', 'main', 'java', 'com', 'example', 'db', 'dbschool.sql')
OUT = os.path.join(ROOT, 'database', 'seed.sql')

rnd = random.Random(2026)
PASSWORD_HASH = None  # backend tu ma hoa mat khau mac dinh khi khoi dong

HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý']
LOT_NAM = ['Văn', 'Hữu', 'Đức', 'Minh', 'Quốc', 'Gia', 'Thành', 'Anh', 'Công', 'Hoàng']
LOT_NU = ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Bảo', 'Phương', 'Minh', 'Khánh', 'Mai', 'Diệu']
TEN_NAM = ['An', 'Bảo', 'Cường', 'Dũng', 'Duy', 'Hải', 'Hiếu', 'Hùng', 'Huy', 'Khang', 'Khoa', 'Kiên', 'Long', 'Lộc',
           'Nam', 'Nghĩa', 'Phát', 'Phúc', 'Quân', 'Sơn', 'Tài', 'Thắng', 'Thịnh', 'Tiến', 'Toàn', 'Trí', 'Trung', 'Tuấn', 'Vinh', 'Vũ']
TEN_NU = ['Anh', 'Châu', 'Chi', 'Dung', 'Giang', 'Hà', 'Hân', 'Hằng', 'Hoa', 'Hương', 'Lan', 'Linh', 'Loan', 'Mai', 'My',
          'Nga', 'Ngân', 'Nhi', 'Nhung', 'Oanh', 'Phương', 'Quỳnh', 'Tâm', 'Thảo', 'Thư', 'Trang', 'Trâm', 'Uyên', 'Vy', 'Yến']
DUONG = ['Lê Lợi', 'Nguyễn Huệ', 'Trần Hưng Đạo', 'Hai Bà Trưng', 'Lý Thường Kiệt', 'Nguyễn Trãi', 'Điện Biên Phủ',
         'Cách Mạng Tháng 8', 'Võ Văn Tần', 'Phan Đình Phùng', 'Lê Văn Sỹ', 'Nguyễn Thị Minh Khai']
QUAN = ['Quận 1', 'Quận 3', 'Quận 5', 'Quận 10', 'Quận Bình Thạnh', 'Quận Phú Nhuận', 'Quận Tân Bình', 'TP. Thủ Đức']
SUBJECT_CODES = {'Toán': 'TOAN', 'Ngữ Văn': 'VAN', 'Tiếng Anh': 'ANH', 'Vật lý': 'LY', 'Hóa học': 'HOA',
                 'Công nghệ': 'CN', 'Giáo dục công dân': 'GDCD', 'Thể dục': 'TD', 'Sinh học': 'SINH',
                 'Tin học': 'TIN', 'Địa lý': 'DIA', 'Lịch sử': 'SU'}
SCORE_TYPES = {'1': 'REGULAR', '2': 'TEST_45', '3': 'MIDTERM', '5': 'FINAL'}


def parse_dump(path):
    """Doc cac cau lenh INSERT cua file dump phpMyAdmin thanh list dict."""
    text = open(path, encoding='utf-8').read()
    data = {}
    for m in re.finditer(r"INSERT INTO `(\w+)` \(([^)]*)\) VALUES\s*(.*?);\s*\n", text, re.S):
        table, body = m.group(1), m.group(3)
        cols = [c.strip(' `') for c in m.group(2).split(',')]
        rows, i, n = [], 0, len(body)
        while i < n:
            if body[i] != '(':
                i += 1
                continue
            i += 1
            row, cur, inq = [], '', False
            while True:
                ch = body[i]
                if inq:
                    if ch == '\\':
                        cur += body[i + 1]; i += 2; continue
                    if ch == "'":
                        if i + 1 < n and body[i + 1] == "'":
                            cur += "'"; i += 2; continue
                        inq = False; i += 1; continue
                    cur += ch; i += 1; continue
                if ch == "'":
                    inq = True; i += 1; continue
                if ch in ',)':
                    v = cur.strip()
                    row.append(None if v == 'NULL' else v)
                    cur = ''; i += 1
                    if ch == ')':
                        break
                    continue
                cur += ch; i += 1
            rows.append(dict(zip(cols, row)))
        data.setdefault(table, []).extend(rows)
    return data


def q(v):
    if v is None:
        return 'NULL'
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace('\\', '\\\\').replace("'", "''") + "'"


def insert(table, cols, rows, chunk=500):
    out = []
    for k in range(0, len(rows), chunk):
        part = rows[k:k + chunk]
        out.append(f"INSERT INTO {table} ({', '.join(cols)}) VALUES\n" +
                   ',\n'.join('(' + ', '.join(q(v) for v in r) + ')' for r in part) + ';')
    return '\n'.join(out)


def person_name(gender):
    if gender == 'MALE':
        return f"{rnd.choice(HO)} {rnd.choice(LOT_NAM)} {rnd.choice(TEN_NAM)}"
    return f"{rnd.choice(HO)} {rnd.choice(LOT_NU)} {rnd.choice(TEN_NU)}"


def address():
    return f"{rnd.randint(1, 450)} {rnd.choice(DUONG)}, {rnd.choice(QUAN)}, TP. Hồ Chí Minh"


def phone():
    return rnd.choice(['090', '091', '093', '097', '098', '070', '077', '086']) + ''.join(str(rnd.randint(0, 9)) for _ in range(7))


def main():
    old = parse_dump(OLD_DUMP)
    old_users = {u['id']: u for u in old['users']}
    role_of = {a['user_id']: a['role_id'] for a in old['accounts']}
    out = ['-- Du lieu mau. Sinh tu dong boi database/tools/generate_seed.py, khong sua tay.',
           '-- password_hash de NULL: khi khoi dong, backend tu ma hoa mat khau mac dinh (DEFAULT_PASSWORD, mac dinh 123456) bang BCrypt', 'USE school_j2ee;', 'SET NAMES utf8mb4;', '']

    out.append(insert('roles', ['id', 'code', 'name'],
                      [(1, 'ADMIN', 'Quản trị viên'), (2, 'TEACHER', 'Giáo viên chủ nhiệm'), (3, 'PARENT', 'Phụ huynh')]))

    # --- Tai khoan: admin + 30 GVCN (giao vien dang chu nhiem trong du lieu cu)
    users = [(1, 'admin', 'admin@example.com', PASSWORD_HASH, 'Quản Trị Viên', '0900000000', 'MALE',
              '1990-01-01', 'Phòng giáo vụ', 1)]
    classes = sorted(old['classes'], key=lambda c: int(c['id']))
    teacher_new_id = {}
    next_id = 2
    for idx, c in enumerate(classes, start=1):
        t = old_users[c['teacher_id']]
        gender = 'MALE' if t['gender'] == '1' else 'FEMALE'
        teacher_new_id[c['teacher_id']] = next_id
        users.append((next_id, f'gv{idx:02d}', f'gv{idx:02d}@example.com', PASSWORD_HASH, person_name(gender),
                      phone(), gender, t['dob'], address(), 2))
        next_id += 1

    # --- Mon hoc
    subjects = [(int(s['id']), SUBJECT_CODES.get(s['name'], 'MH' + s['id']), s['name'], True)
                for s in old['subjects']]

    # --- Lop hoc
    class_rows = [(int(c['id']), c['name'], int(re.match(r'\d+', c['name']).group()), teacher_new_id[c['teacher_id']])
                  for c in classes]

    # --- Hoc sinh: lop o hoc ky hien tai (term_id = 0 trong du lieu cu)
    student_class = {}
    for sc in old['students_classes']:
        if sc['term_id'] == '0':
            student_class[sc['student_id']] = int(sc['class_id'])
    student_ids = sorted((uid for uid, r in role_of.items() if r == '3'), key=int)
    students, student_new_id = [], {}
    for n, uid in enumerate(student_ids, start=1):
        u = old_users[uid]
        gender = 'MALE' if u['gender'] == '1' else 'FEMALE'
        dob = date(2010, 1, 1) + timedelta(days=rnd.randint(0, 364))
        students.append((n, f'HS{n:04d}', person_name(gender), gender, dob.isoformat(), phone(), None, address(),
                         'STUDYING', student_class.get(uid)))
        student_new_id[uid] = n
    # vai hoc sinh co trang thai khac de demo
    for n in (17, 133, 251):
        students[n - 1] = students[n - 1][:8] + ('SUSPENDED' if n == 17 else 'DROPPED',) + students[n - 1][9:]

    # --- Phu huynh: 1 tai khoan cho moi hoc sinh lop 10A1, them 1 phu huynh co 2 con (lop 10A1 va 10A2)
    parents, links = [], []
    first_class = class_rows[0][0]
    kids_10a1 = [s for s in students if s[9] == first_class]
    for k, s in enumerate(kids_10a1, start=1):
        gender = rnd.choice(['MALE', 'FEMALE'])
        family = s[2].split()[0]
        name = f"{family} {rnd.choice(LOT_NAM if gender == 'MALE' else LOT_NU)} {rnd.choice(TEN_NAM if gender == 'MALE' else TEN_NU)}"
        users.append((next_id, f'ph{k:02d}', f'ph{k:02d}@example.com', PASSWORD_HASH, name, phone(), gender,
                      None, s[7], 3))
        links.append((next_id, s[0], 'FATHER' if gender == 'MALE' else 'MOTHER'))
        next_id += 1
    second_kid = next(s for s in students if s[9] == class_rows[1][0])
    users.append((next_id, 'phuhuynh', 'phuhuynh@example.com', PASSWORD_HASH, 'Trần Thị Hạnh', phone(), 'FEMALE',
                  None, kids_10a1[0][7], 3))
    links += [(next_id, kids_10a1[0][0], 'MOTHER'), (next_id, second_kid[0], 'MOTHER')]
    next_id += 1

    # Gmail that nhom da them lam Test user tren Google Cloud: dang nhap Google duoc ngay
    google_emails = {'admin': 'lecongvinh12102005@gmail.com', 'gv01': 'phuochung1311@gmail.com',
                     'gv02': 'huythieu2005@gmail.com', 'phuhuynh': 'trananhkhang121105@gmail.com',
                     'ph01': 'qlhs.j2ee.demo@gmail.com'}
    users = [(u[0], u[1], google_emails.get(u[1], u[2])) + tuple(u[3:]) for u in users]
    out.append(insert('users', ['id', 'username', 'email', 'password_hash', 'full_name', 'phone', 'gender', 'dob',
                                'address', 'role_id'], users))
    out.append(insert('subjects', ['id', 'code', 'name', 'active'], subjects))
    out.append(insert('classes', ['id', 'name', 'grade_level', 'homeroom_teacher_id'], class_rows))
    out.append(insert('students', ['id', 'student_code', 'full_name', 'gender', 'dob', 'phone', 'email', 'address',
                                   'status', 'class_id'], students))
    out.append(insert('parent_students', ['parent_id', 'student_id', 'relationship'], links))

    # --- Diem HK1 2025-2026 (term_id = 1 trong du lieu cu)
    scores, seen = [], set()
    for r in old['results']:
        if r['term_id'] != '1' or r['student_id'] not in student_new_id or r['type'] not in SCORE_TYPES:
            continue
        key = (student_new_id[r['student_id']], int(r['subject_id']), SCORE_TYPES[r['type']])
        if key in seen:
            continue
        seen.add(key)
        scores.append(key + (float(r['grade']),))
    out.append(insert('scores', ['student_id', 'subject_id', 'score_type', 'value'], scores))

    # --- Khoan thu
    fees = [(1, 'Học phí học kỳ 1', 'Học phí học kỳ 1 năm học 2025-2026', 1200000, '2026-12-15', None),
            (2, 'Bảo hiểm y tế học sinh', 'BHYT 6 tháng', 631800, '2026-12-31', None),
            (3, 'Quỹ lớp 10A1', 'Quỹ hoạt động lớp học kỳ 1', 200000, '2026-12-10', first_class)]
    out.append(insert('fees', ['id', 'name', 'description', 'amount', 'due_date', 'class_id', 'created_by'],
                      [f + (1,) for f in fees]))
    sf, payments, sf_id = [], [], 1
    base_time = datetime(2026, 11, 10, 8, 0, 0)
    for f in fees:
        for s in students:
            if s[8] != 'STUDYING' or (f[5] is not None and s[9] != f[5]):
                continue
            paid = f[0] == 1 and rnd.random() < 0.45
            paid_at = (base_time + timedelta(minutes=rnd.randint(0, 60 * 24 * 10))) if paid else None
            sf.append((sf_id, f[0], s[0], f[3], 'PAID' if paid else 'UNPAID',
                       paid_at.strftime('%Y-%m-%d %H:%M:%S') if paid_at else None))
            if paid:
                oid = f'SEED{sf_id:06d}'
                payments.append((sf_id, None, oid, oid, f[3], 'SUCCESS', str(4000000000 + sf_id), 0,
                                 'Thành công (dữ liệu mẫu)', paid_at.strftime('%Y-%m-%d %H:%M:%S'),
                                 paid_at.strftime('%Y-%m-%d %H:%M:%S')))
            sf_id += 1
    out.append(insert('student_fees', ['id', 'fee_id', 'student_id', 'amount', 'status', 'paid_at'], sf))
    out.append(insert('payments', ['student_fee_id', 'payer_id', 'order_id', 'request_id', 'amount', 'status',
                                   'trans_id', 'result_code', 'message', 'created_at', 'paid_at'], payments))

    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n\n'.join(out) + '\n')
    print(f'Wrote {OUT}: {len(users)} users, {len(class_rows)} classes, {len(students)} students, '
          f'{len(links)} parent links, {len(scores)} scores, {len(sf)} student fees, {len(payments)} payments')


if __name__ == '__main__':
    sys.exit(main())
