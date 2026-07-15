-- Kalender resmi Indonesia 2026 berdasarkan SKB 3 Menteri
-- No. 1497/2025, No. 2/2025, dan No. 5/2025.
-- Cuti bersama dicatat tetapi tidak otomatis memakai multiplier lembur
-- karena penerapannya pada perusahaan mengikuti kebijakan perusahaan.

INSERT INTO outsource_holidays
    (holiday_date, name, holiday_type, applies_to_overtime, source)
VALUES
    ('2026-01-01', 'Tahun Baru 2026 Masehi', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-01-16', 'Isra Mikraj Nabi Muhammad SAW', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-02-16', 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-02-17', 'Tahun Baru Imlek 2577 Kongzili', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-18', 'Cuti Bersama Hari Suci Nyepi', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-19', 'Hari Suci Nyepi Tahun Baru Saka 1948', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-20', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-21', 'Hari Raya Idul Fitri 1447 H', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-22', 'Hari Raya Idul Fitri 1447 H', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-23', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-03-24', 'Cuti Bersama Hari Raya Idul Fitri 1447 H', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-04-03', 'Wafat Yesus Kristus', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-04-05', 'Hari Kebangkitan Yesus Kristus', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-01', 'Hari Buruh Internasional', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-14', 'Kenaikan Yesus Kristus', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-15', 'Cuti Bersama Kenaikan Yesus Kristus', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-27', 'Hari Raya Idul Adha 1447 H', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-28', 'Cuti Bersama Hari Raya Idul Adha 1447 H', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-05-31', 'Hari Raya Waisak 2570 BE', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-06-01', 'Hari Lahir Pancasila', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-06-16', 'Tahun Baru Islam 1448 H', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-08-17', 'Hari Proklamasi Kemerdekaan', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-08-25', 'Maulid Nabi Muhammad SAW', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-12-24', 'Cuti Bersama Kelahiran Yesus Kristus', 'joint_leave', 0, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025'),
    ('2026-12-25', 'Kelahiran Yesus Kristus', 'national', 1, 'SKB 3 Menteri No. 1497/2025, 2/2025, 5/2025')
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    holiday_type = VALUES(holiday_type),
    source = VALUES(source);
