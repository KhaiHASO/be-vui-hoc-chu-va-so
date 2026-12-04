#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Biên soạn & chuẩn hóa Ngân hàng 120 câu hỏi Ôn Tập Cuối HK1 Khối 1 (2026-2027)
từ 2 tài liệu gốc của Trường TH Nguyễn Thái Học (Phường Trảng Dài):
- NGÂN HÀNG ĐỀ TOÁN HK1. K1 26-27.doc (60 câu: 20 Mức 1, 20 Mức 2, 20 Mức 3)
- NGÂN HÀNG ĐỀ MÔN TVHKI 26-27.doc (60 câu: 20 Mức 1, 20 Mức 2, 20 Mức 3)
"""

import json
import os

SOURCE_TOAN = "Ngân hàng đề Toán HK1 Khối 1 (2026-2027)"
SOURCE_TV = "Ngân hàng đề Tiếng Việt HK1 Khối 1 (2026-2027)"

def q(subject, level, topic, prompt, options, correct_answer, explanation, visual_hint="", tier="free"):
    assert correct_answer in options, f"Answer '{correct_answer}' not in {options} for: {prompt}"
    return {
        "subject": subject,
        "level": level,
        "topic": topic,
        "question_type": "mcq",
        "prompt": prompt,
        "visual_hint": visual_hint,
        "options": options,
        "correct_answer": correct_answer,
        "explanation": explanation,
        "tier": tier,
        "source_ref": SOURCE_TOAN if subject == "toan" else SOURCE_TV,
    }

QUESTIONS = [
    # =========================================================================
    # TOÁN HK1 — MỨC 1: NHẬN BIẾT (20 CÂU)
    # =========================================================================
    q("toan", 1, "Đọc số", "Số 0 đọc là gì?", ["Không", "Một", "Hai"], "Không", "Số 0 đọc là 'Không'."),
    q("toan", 1, "Đọc số", "Số 5 đọc là gì?", ["Lăm", "Băm", "Năm"], "Năm", "Số 5 đứng một mình đọc chuẩn là 'Năm'."),
    q("toan", 1, "Đọc số", "Số 7 đọc là gì?", ["Tám", "Bảy", "Sáu"], "Bảy", "Số 7 đọc là 'Bảy'."),
    q("toan", 1, "Đọc số", "Số 9 đọc là gì?", ["Tám", "Mười", "Chín"], "Chín", "Số 9 đọc là 'Chín'."),
    q("toan", 1, "Đọc số", "Số 10 đọc là gì?", ["Tám", "Chín", "Mười"], "Mười", "Số 10 đọc là 'Mười'."),
    q("toan", 1, "Viết số", "Số “Ba” viết là:", ["5", "7", "3"], "3", "Số 'Ba' viết bằng chữ số 3."),
    q("toan", 1, "Viết số", "Số “Bốn” viết là:", ["6", "5", "4"], "4", "Số 'Bốn' viết bằng chữ số 4."),
    q("toan", 1, "Viết số", "Số “Sáu” viết là:", ["8", "6", "7"], "6", "Số 'Sáu' viết bằng chữ số 6."),
    q("toan", 1, "Viết số", "Số “Tám” viết là:", ["9", "10", "8"], "8", "Số 'Tám' viết bằng chữ số 8."),
    q("toan", 1, "Viết số", "Số “Mười” viết là:", ["7", "10", "8"], "10", "Số 'Mười' viết là 10."),
    q("toan", 1, "Đếm số", "Hình bên dưới có mấy con chim?", ["8", "9", "7"], "8", "Đếm lần lượt từng chú chim: có tất cả 8 con chim.", "🐦 🐦 🐦 🐦  🐦 🐦 🐦 🐦"),
    q("toan", 1, "Đếm số", "Hình bên dưới có mấy cây nấm?", ["9", "7", "8"], "7", "Đếm từng cây nấm: có tất cả 7 cây nấm.", "🍄 🍄 🍄 🍄 🍄 🍄 🍄"),
    q("toan", 1, "Đếm số", "Hình bên dưới có mấy quả bí ngô?", ["7", "5", "6"], "6", "Đếm từng quả bí ngô: có tất cả 6 quả.", "🎃 🎃 🎃 🎃 🎃 🎃"),
    q("toan", 1, "Đếm số", "Hình bên dưới có mấy ngôi sao?", ["4", "5", "6"], "5", "Đếm lần lượt: có tất cả 5 ngôi sao.", "⭐ ⭐ ⭐ ⭐ ⭐"),
    q("toan", 1, "Đếm số", "Hình bên dưới có mấy chú chim cánh cụt?", ["10", "7", "9"], "9", "Đếm lần lượt: có tất cả 9 chú chim cánh cụt.", "🐧 🐧 🐧 🐧 🐧  🐧 🐧 🐧 🐧"),
    q("toan", 1, "Hình học", "Hình bên dưới có mấy hình vuông màu xanh?", ["4", "5", "6"], "5", "Đếm từng hình vuông xanh: có 5 hình vuông.", "🟦 🟦 🟦 🟦 🟦"),
    q("toan", 1, "Hình học", "Hình bên dưới có mấy hình tròn?", ["4", "6", "5"], "4", "Đếm từng hình tròn: có 4 hình tròn.", "🟠 🟠 🟠 🟠"),
    q("toan", 1, "Số liền trước - liền sau", "Số liền sau của số 6 là số nào?", ["5", "7", "8"], "7", "Số liền sau của 6 là 6 + 1 = 7."),
    q("toan", 1, "Số liền trước - liền sau", "Số liền trước của số 9 là số nào?", ["8", "10", "7"], "8", "Số liền trước của 9 là 9 − 1 = 8."),
    q("toan", 1, "Phép tính phạm vi 10", "Kết quả của phép tính 4 + 3 là:", ["6", "7", "8"], "7", "4 thêm 3 bằng 7."),

    # =========================================================================
    # TOÁN HK1 — MỨC 2: THÔNG HIỂU (20 CÂU)
    # =========================================================================
    q("toan", 2, "Xếp số theo thứ tự", "Các số: 5, 0, 7, 4, 3 được xếp theo thứ tự từ bé đến lớn là:", ["0, 3, 5, 7, 4", "0, 3, 4, 5, 7", "3, 4, 0, 5, 7"], "0, 3, 4, 5, 7", "Thứ tự tăng dần từ bé đến lớn: 0 < 3 < 4 < 5 < 7."),
    q("toan", 2, "Xếp số theo thứ tự", "Các số: 9, 6, 1, 8, 2 được xếp theo thứ tự từ bé đến lớn là:", ["2, 1, 6, 8, 9", "6, 2, 1, 8, 9", "1, 2, 6, 8, 9"], "1, 2, 6, 8, 9", "Thứ tự tăng dần: 1 < 2 < 6 < 8 < 9."),
    q("toan", 2, "Xếp số theo thứ tự", "Các số: 3, 8, 5, 7, 10 được xếp theo thứ tự từ bé đến lớn là:", ["3, 5, 7, 8, 10", "5, 3, 7, 8, 10", "10, 8, 7, 5, 3"], "3, 5, 7, 8, 10", "Thứ tự tăng dần: 3 < 5 < 7 < 8 < 10."),
    q("toan", 2, "Xếp số theo thứ tự", "Các số: 0, 4, 9, 1, 6 được xếp theo thứ tự từ lớn đến bé là:", ["9, 6, 4, 1, 0", "0, 1, 4, 6, 9", "9, 4, 6, 1, 0"], "9, 6, 4, 1, 0", "Thứ tự giảm dần từ lớn đến bé: 9 > 6 > 4 > 1 > 0."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 7 + … = 10. Số thích hợp điền vào chỗ chấm là:", ["3", "2", "1"], "3", "7 + 3 = 10 nên số cần điền là 3."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 7 + … = 9. Số thích hợp điền vào chỗ chấm là:", ["3", "2", "4"], "2", "7 + 2 = 9 nên số cần điền là 2."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 4 + … = 10. Số thích hợp điền vào chỗ chấm là:", ["3", "2", "6"], "6", "4 + 6 = 10 nên số cần điền là 6."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 6 + … = 9. Số thích hợp điền vào chỗ chấm là:", ["5", "3", "2"], "3", "6 + 3 = 9 nên số cần điền là 3."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 2 + … = 10. Số thích hợp điền vào chỗ chấm là:", ["6", "7", "8"], "8", "2 + 8 = 10 nên số cần điền là 8."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 7 + … = 7. Số thích hợp điền vào chỗ chấm là:", ["0", "7", "2"], "0", "Một số cộng với 0 bằng chính nó: 7 + 0 = 7."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 9 − … = 1. Số thích hợp điền vào chỗ chấm là:", ["6", "7", "8"], "8", "9 − 8 = 1 nên số cần điền là 8."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 7 − … = 2. Số thích hợp điền vào chỗ chấm là:", ["3", "5", "4"], "5", "7 − 5 = 2 nên số cần điền là 5."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 10 − … = 1. Số thích hợp điền vào chỗ chấm là:", ["8", "0", "9"], "9", "10 − 9 = 1 nên số cần điền là 9."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 9 − … = 5. Số thích hợp điền vào chỗ chấm là:", ["5", "4", "6"], "4", "9 − 4 = 5 nên số cần điền là 4."),
    q("toan", 2, "Điền số còn thiếu", "Cho phép tính: 5 − … = 5. Số thích hợp điền vào chỗ chấm là:", ["3", "5", "0"], "0", "5 − 0 = 5 nên số cần điền là 0."),
    q("toan", 2, "So sánh", "Dấu thích hợp điền vào chỗ chấm: 4 + 3 … 8", [">", "<", "="], "<", "Ta có 4 + 3 = 7. Vì 7 < 8 nên điền dấu <."),
    q("toan", 2, "So sánh", "Dấu thích hợp điền vào chỗ chấm: 9 − 3 … 6", [">", "<", "="], "=", "Ta có 9 − 3 = 6. Vì 6 = 6 nên điền dấu =."),
    q("toan", 2, "So sánh", "Dấu thích hợp điền vào chỗ chấm: 5 + 4 … 8", [">", "<", "="], ">", "Ta có 5 + 4 = 9. Vì 9 > 8 nên điền dấu >."),
    q("toan", 2, "Điền dấu phép tính", "Dấu phép tính thích hợp điền vào chỗ chấm: 8 … 3 = 5", ["+", "−", "="], "−", "8 − 3 = 5 nên điền dấu trừ (−)."),
    q("toan", 2, "Điền dấu phép tính", "Dấu phép tính thích hợp điền vào chỗ chấm: 6 … 4 = 10", ["+", "−", "="], "+", "6 + 4 = 10 nên điền dấu cộng (+)."),

    # =========================================================================
    # TOÁN HK1 — MỨC 3: VẬN DỤNG (20 CÂU)
    # =========================================================================
    q("toan", 3, "Phép tính 2 bước", "Kết quả của phép tính: 3 + 4 + 2 = ?", ["8", "9", "10"], "9", "Tính từ trái sang phải: 3 + 4 = 7, sau đó 7 + 2 = 9."),
    q("toan", 3, "Phép tính 2 bước", "Kết quả của phép tính: 10 − 4 + 2 = ?", ["8", "4", "6"], "8", "Tính từ trái sang phải: 10 − 4 = 6, sau đó 6 + 2 = 8."),
    q("toan", 3, "Phép tính 2 bước", "Kết quả của phép tính: 9 − 5 − 2 = ?", ["2", "3", "4"], "2", "Tính từ trái sang phải: 9 − 5 = 4, sau đó 4 − 2 = 2."),
    q("toan", 3, "Phép tính 2 bước", "Kết quả của phép tính: 5 + 5 − 3 = ?", ["6", "7", "8"], "7", "Tính từ trái sang phải: 5 + 5 = 10, sau đó 10 − 3 = 7."),
    q("toan", 3, "Phép tính 2 bước", "Kết quả của phép tính: 8 − 3 + 4 = ?", ["9", "8", "10"], "9", "8 − 3 = 5, rồi 5 + 4 = 9."),
    q("toan", 3, "Tìm số ẩn", "Số thích hợp điền vào ô trống: 2 + □ + 3 = 9", ["3", "4", "5"], "4", "Ta có 2 + 3 = 5. Để tổng bằng 9 thì ô trống là 9 − 5 = 4."),
    q("toan", 3, "Tìm số ẩn", "Số thích hợp điền vào ô trống: 10 − □ − 2 = 5", ["2", "3", "4"], "3", "10 − 2 = 8, mà 8 − 3 = 5 nên ô trống là 3."),
    q("toan", 3, "Tìm số ẩn", "Số thích hợp điền vào chỗ chấm: 4 + 5 = 6 + …", ["2", "3", "4"], "3", "Vế trái 4 + 5 = 9. Vế phải 6 + 3 = 9 nên điền số 3."),
    q("toan", 3, "Tìm số ẩn", "Số thích hợp điền vào chỗ chấm: 10 − 2 = … + 5", ["3", "4", "2"], "3", "10 − 2 = 8. Ta có 3 + 5 = 8 nên điền số 3."),
    q("toan", 3, "So sánh biểu thức", "So sánh hai biểu thức: 3 + 5 … 10 − 2", [">", "<", "="], "=", "3 + 5 = 8 và 10 − 2 = 8, hai vế bằng nhau."),
    q("toan", 3, "So sánh biểu thức", "So sánh hai biểu thức: 9 − 4 … 2 + 4", [">", "<", "="], "<", "9 − 4 = 5 còn 2 + 4 = 6. Vì 5 < 6 nên điền dấu <."),
    q("toan", 3, "Đặc điểm dãy số", "Cho dãy số theo quy luật: 0, 2, 4, 6, …, 10. Số cần điền là:", ["7", "8", "9"], "8", "Dãy số chẵn tăng thêm 2 đơn vị mỗi bước: 6 + 2 = 8."),
    q("toan", 3, "Đặc điểm dãy số", "Cho dãy số theo quy luật: 1, 3, 5, …, 9. Số cần điền là:", ["6", "7", "8"], "7", "Dãy số lẻ tăng thêm 2 đơn vị mỗi bước: 5 + 2 = 7."),
    q("toan", 3, "Đặc điểm dãy số", "Số lớn nhất có một chữ số là số nào?", ["8", "9", "10"], "9", "Các số có một chữ số là 0 đến 9, lớn nhất là 9."),
    q("toan", 3, "Đặc điểm dãy số", "Có bao nhiêu số lớn hơn 3 và bé hơn 8?", ["3 số", "4 số", "5 số"], "4 số", "Các số đó là 4, 5, 6, 7 — có tất cả 4 số."),
    q("toan", 3, "Toán có lời văn", "Trên cành có 6 con chim, bay tới thêm 3 con chim nữa. Phép tính tìm số chim trên cành là:", ["6 + 3 = 9", "6 − 3 = 3", "9 − 6 = 3"], "6 + 3 = 9", "Bay tới thêm nghĩa là làm phép cộng: 6 + 3 = 9 con chim.", "🐦×6  +  🐦×3"),
    q("toan", 3, "Toán có lời văn", "Lan có 9 quả táo, Lan cho em 4 quả táo. Lan còn lại mấy quả táo?", ["4 quả", "5 quả", "6 quả"], "5 quả", "Cho đi làm phép trừ: 9 − 4 = 5 quả táo.", "🍎🍎🍎🍎🍎🍎🍎🍎🍎  ➜  −4"),
    q("toan", 3, "Toán có lời văn", "Mẹ mua 5 cái bánh chưng và 4 cái bánh tét. Mẹ mua tất cả mấy cái bánh?", ["8 cái", "9 cái", "10 cái"], "9 cái", "Tính tất cả làm phép cộng: 5 + 4 = 9 cái bánh."),
    q("toan", 3, "Hình học vận dụng", "Một khối rubik (khối lập phương) có hình dạng các mặt là hình gì?", ["Hình tròn", "Hình tam giác", "Hình vuông"], "Hình vuông", "Cả 6 mặt của khối lập phương đều là hình vuông.", "🎲"),
    q("toan", 3, "Toán có lời văn", "Bãi cỏ có 10 con bò, có 3 con đi về chuồng. Phép tính tìm số bò còn lại trên bãi cỏ là:", ["10 + 3 = 13", "10 − 3 = 7", "7 + 3 = 10"], "10 − 3 = 7", "Đi về chuồng bớt đi 3 con: 10 − 3 = 7 con bò.", "🐄×10  ➜  −3"),

    # =========================================================================
    # TIẾNG VIỆT HK1 — MỨC 1: NHẬN BIẾT (20 CÂU)
    # =========================================================================
    q("tieng_viet", 1, "Điền âm l hay n", "Điền l hay n vào chỗ trống: “cái …ón”", ["l", "n", "m"], "n", "Từ đúng chính tả là 'cái nón'."),
    q("tieng_viet", 1, "Điền âm l hay n", "Điền l hay n vào chỗ trống: “quả …ê”", ["n", "l", "r"], "l", "Từ đúng chính tả là 'quả lê'."),
    q("tieng_viet", 1, "Điền âm c hay k", "Điền c hay k vào chỗ trống: “cây …éo”", ["c", "k", "q"], "k", "Trước âm e, ê, i ta viết 'k': cây kéo."),
    q("tieng_viet", 1, "Điền âm c hay k", "Điền c hay k vào chỗ trống: “con …á”", ["k", "c", "q"], "c", "Trước âm a ta viết 'c': con cá."),
    q("tieng_viet", 1, "Điền âm c hay k", "Điền c hay k vào chỗ trống: “con …iến”", ["c", "k", "g"], "k", "Trước âm i (iê) ta viết 'k': con kiến."),
    q("tieng_viet", 1, "Điền vần iêm hay yêm", "Điền iêm hay yêm vào chỗ trống: “cái … dãi”", ["iêm", "yêm", "êm"], "yêm", "Không có âm đầu đứng trước nên viết 'yêm': cái yếm dãi."),
    q("tieng_viet", 1, "Điền vần iêm hay yêm", "Điền iêm hay yêm vào chỗ trống: “lúa ch…”", ["yêm", "iêm", "êm"], "iêm", "Có âm đầu ch đứng trước nên viết 'iêm': lúa chiêm."),
    q("tieng_viet", 1, "Điền vần ung hay un", "Điền ung hay un vào chỗ trống: “con c… con”", ["ung", "un", "uông"], "un", "Từ đúng chính tả là 'con cún con' (vần un)."),
    q("tieng_viet", 1, "Điền vần ung hay un", "Điền ung hay un vào chỗ trống: “tết tr… thu”", ["un", "ung", "uông"], "ung", "Từ đúng chính tả là 'tết trung thu' (vần ung)."),
    q("tieng_viet", 1, "Nhận diện âm vần", "Tiếng “bưởi” có chứa vần nào?", ["ươi", "uôi", "ươu"], "ươi", "Tiếng 'bưởi' gồm âm đầu b và vần 'ươi' + thanh hỏi."),
    q("tieng_viet", 1, "Nhận diện âm vần", "Tiếng “chuối” có chứa vần nào?", ["ươi", "uôi", "ôi"], "uôi", "Tiếng 'chuối' gồm âm đầu ch và vần 'uôi' + thanh sắc."),
    q("tieng_viet", 1, "Nhận diện âm vần", "Tiếng “hươu” có chứa vần nào?", ["ươu", "ưu", "uôn"], "ươu", "Tiếng 'hươu' gồm âm đầu h và vần 'ươu'."),
    q("tieng_viet", 1, "Nhận diện âm vần", "Tiếng “trường” có chứa vần nào?", ["ương", "uông", "ươn"], "ương", "Tiếng 'trường' gồm âm đầu tr và vần 'ương' + thanh huyền."),
    q("tieng_viet", 1, "Nhận diện âm vần", "Tiếng “chiêng” có chứa vần nào?", ["iên", "iêng", "ênh"], "iêng", "Tiếng 'chiêng' gồm âm đầu ch và vần 'iêng'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["cô ráo", "cô giáo", "cô dáo"], "cô giáo", "Từ viết đúng chính tả là 'cô giáo'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["giảng bài", "dảng bài", "rảng bài"], "giảng bài", "Từ viết đúng chính tả là 'giảng bài'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["bánh trưng", "bánh chưng", "bánh tưng"], "bánh chưng", "Từ viết đúng chính tả là 'bánh chưng'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["mạng nhện", "mạng nhẹn", "mạng nện"], "mạng nhện", "Từ viết đúng chính tả là 'mạng nhện'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["điểm mười", "điễm mười", "điểm mừi"], "điểm mười", "Từ viết đúng chính tả là 'điểm mười'."),
    q("tieng_viet", 1, "Chọn từ đúng", "Chọn từ viết đúng chính tả:", ["yêu thương", "iêu thương", "yêu thuơng"], "yêu thương", "Tiếng 'yêu' đứng không có âm đầu viết bằng 'y': yêu thương."),

    # =========================================================================
    # TIẾNG VIỆT HK1 — MỨC 2: THÔNG HIỂU (20 CÂU)
    # =========================================================================
    q("tieng_viet", 2, "Điền g hay gh", "Điền g hay gh vào chỗ trống: “Bé ôm …ối ngủ ngon lành trên …ế đệm.”", ["g — gh", "gh — g", "g — g"], "g — gh", "Trước ô viết 'g' (gối), trước ê viết 'gh' (ghế)."),
    q("tieng_viet", 2, "Điền ng hay ngh", "Điền ng hay ngh vào chỗ trống: “…ỉ hè, gia đình bé …a về quê nội chơi.”", ["Ngh — Ng", "Ng — Ngh", "Ngh — Ngh"], "Ngh — Ng", "Trước i viết 'ngh' (Nghỉ), trước a viết 'ng' (Nga)."),
    q("tieng_viet", 2, "Điền ng hay ngh", "Điền ng hay ngh vào chỗ trống: “Chúng em ngồi ngay …ắn và lắng tai …e cô giáo giảng bài.”", ["ng — ngh", "ngh — ng", "ng — ng"], "ng — ngh", "Trước ă viết 'ng' (ngắn), trước e viết 'ngh' (nghe)."),
    q("tieng_viet", 2, "Điền vần iên hay iêng", "Điền iên hay iêng: “Trong công v…, chú chim ngói ngh… cái mỏ cất tiếng hót líu lo.”", ["iên — iêng", "iêng — iên", "iên — iên"], "iên — iêng", "Từ đúng là 'công viên' (iên) và 'nghiêng' (iêng)."),
    q("tieng_viet", 2, "Điền vần ang hay ăng", "Điền ang hay ăng: “Chúng em l… tai nghe cô giáo gi… bài.”", ["ăng — ang", "ang — ăng", "ăng — ăng"], "ăng — ang", "Từ đúng là 'lắng tai' (ăng) và 'giảng bài' (ang)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Trời mưa bé đi cân thận kẻo nga.”", ["cẩn — ngã", "cẫn — ngả", "cẩn — ngả"], "cẩn — ngã", "Viết đúng là 'cẩn thận' (dấu hỏi) và 'ngã' (dấu ngã)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Giưa trưa, trời nóng bé ngủ mà áo đâm mồ hôi.”", ["Giữa — đẫm", "Giửa — đẩm", "Giữa — đẩm"], "Giữa — đẫm", "Viết đúng là 'Giữa trưa' (ngã) và 'đẫm mồ hôi' (ngã)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Trong giờ vẽ, Nghia bị gay bút chì.”", ["Nghĩa — gãy", "Nghỉa — gảy", "Nghĩa — gảy"], "Nghĩa — gãy", "Viết đúng là 'Nghĩa' (ngã) và 'gãy bút chì' (ngã)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Cô dặn chúng em phai suy nghi kĩ trước khi làm bài.”", ["phải — nghĩ", "phãi — nghỉ", "phải — nghỉ"], "phải — nghĩ", "Viết đúng là 'phải' (hỏi) và 'suy nghĩ' (ngã)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Bà đưa vong ru bé ngu giữa trưa hè.”", ["võng — ngủ", "vỏng — ngũ", "võng — ngũ"], "võng — ngủ", "Viết đúng là 'võng' (ngã) và 'ngủ' (hỏi)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Bố em là ca si. Mẹ em cung là ca sĩ.”", ["sĩ — cũng", "sỉ — củng", "sĩ — củng"], "sĩ — cũng", "Viết đúng là 'ca sĩ' (ngã) và 'cũng' (ngã)."),
    q("tieng_viet", 2, "Điền dấu hỏi hay ngã", "Điền dấu thanh đúng cho câu: “Một chú bé đang chăn cừu bông gia vờ kêu cứu.”", ["bỗng — giả", "bổng — giã", "bỗng — giã"], "bỗng — giả", "Viết đúng là 'bỗng' (ngã) và 'giả vờ' (hỏi)."),
    q("tieng_viet", 2, "Nối cụm từ thành câu", "Nối vế phù hợp cho: “Cái thang cao …”", ["lênh khênh.", "thênh thang.", "lúc sáng tinh mơ."], "lênh khênh.", "Câu đúng nghĩa là: 'Cái thang cao lênh khênh.'"),
    q("tieng_viet", 2, "Nối cụm từ thành câu", "Nối vế phù hợp cho: “Cánh đồng lúa rộng …”", ["thênh thang.", "lênh khênh.", "thăm ông bà nội."], "thênh thang.", "Câu đúng nghĩa là: 'Cánh đồng lúa rộng thênh thang.'"),
    q("tieng_viet", 2, "Nối cụm từ thành câu", "Nối vế phù hợp cho: “Chú gà trống gáy …”", ["lúc sáng tinh mơ.", "tung bờm.", "thênh thang."], "lúc sáng tinh mơ.", "Câu đúng nghĩa là: 'Chú gà trống gáy lúc sáng tinh mơ.'"),
    q("tieng_viet", 2, "Nối cụm từ thành câu", "Nối vế phù hợp cho: “Ngựa phi …”", ["tung bờm.", "luống rau.", "hương thơm lạ."], "tung bờm.", "Câu đúng nghĩa là: 'Ngựa phi tung bờm.'"),
    q("tieng_viet", 2, "Nối cụm từ thành câu", "Nối vế phù hợp cho: “Gió đưa …”", ["hương thơm lạ.", "tung bờm.", "du lịch cùng bố mẹ."], "hương thơm lạ.", "Câu đúng nghĩa là: 'Gió đưa hương thơm lạ.'"),
    q("tieng_viet", 2, "Đếm tiếng chứa vần", "Trong câu “Cái thang cao lênh khênh.”, có mấy tiếng chứa vần “ênh”?", ["1 tiếng", "2 tiếng", "3 tiếng"], "2 tiếng", "Có 2 tiếng chứa vần 'ênh' là: 'lênh' và 'khênh'."),
    q("tieng_viet", 2, "Đếm tiếng chứa vần", "Trong câu “Tiếng chiêng ngân vang khắp buôn làng.”, có mấy tiếng chứa vần “iêng”?", ["1 tiếng", "2 tiếng", "3 tiếng"], "2 tiếng", "Có 2 tiếng chứa vần 'iêng' là: 'Tiếng' và 'chiêng'."),
    q("tieng_viet", 2, "Điền vần ăn hay ăng", "Điền ăn hay ăng vào chỗ trống: “Bé giữ gìn sách vở ngay ng… và tr… sạch.”", ["ăn — ăng", "ăng — ăn", "ăn — ăn"], "ăn — ăng", "Từ đúng là 'ngay ngắn' (ăn) và 'trắng sạch' (ăng)."),

    # =========================================================================
    # TIẾNG VIỆT HK1 — MỨC 3: VẬN DỤNG (20 CÂU)
    # =========================================================================
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “ao”?", ["Chiều hè đầy gió.", "Tôi yêu quý thầy cô giáo.", "Mẹ địu bé lên nương."], "Tôi yêu quý thầy cô giáo.", "Tiếng 'giáo' trong câu có chứa vần 'ao'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “ang”?", ["Cô giáo dạy em tính nhẩm.", "Cái thang cao lênh khênh.", "Củ gừng bé hơn củ riềng."], "Cái thang cao lênh khênh.", "Tiếng 'thang' có chứa vần 'ang'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào KHÔNG có tiếng chứa vần “at”?", ["Rừng già có nhiều gỗ quý.", "Sân trường em có nhiều cây bóng mát.", "Cánh đồng lúa rộng bát ngát."], "Rừng già có nhiều gỗ quý.", "'mát', 'bát', 'ngát' đều chứa vần 'at'; câu 'Rừng già có nhiều gỗ quý' không có."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào KHÔNG có tiếng chứa vần “am”?", ["Buổi sáng bố mẹ em đều đi làm.", "Em kính trọng thầy cô giáo.", "Cây cam nhà bà sai trĩu quả."], "Em kính trọng thầy cô giáo.", "'làm' và 'cam' chứa vần 'am'; câu 'Em kính trọng thầy cô giáo' không có."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “ân”?", ["Mẹ em là cô y tá.", "Em đi xem múa lân.", "Mùa đông trời rất lạnh."], "Em đi xem múa lân.", "Tiếng 'lân' chứa vần 'ân'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “anh”?", ["Bà nội ngồi gói bánh chưng.", "Long chơi đá bóng rất giỏi.", "Chim sơn ca hót rất hay."], "Bà nội ngồi gói bánh chưng.", "Tiếng 'bánh' chứa vần 'anh'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào KHÔNG có tiếng chứa vần “uôi”?", ["Năm nay em sáu tuổi.", "Cây chuối nhà bà đang ra trái.", "Mẹ cho bé Mai đi siêu thị chơi."], "Mẹ cho bé Mai đi siêu thị chơi.", "'tuổi' và 'chuối' chứa vần 'uôi'; câu còn lại không có."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “êt”?", ["Tết đến bé thêm một tuổi.", "Ông em rất vui tính.", "Hôm nay trăng sáng quá."], "Tết đến bé thêm một tuổi.", "Tiếng 'Tết' chứa vần 'êt'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào KHÔNG có tiếng chứa vần “ương”?", ["Con đường này có nhiều cây xanh.", "Tôi yêu quý thầy cô giáo.", "Mẹ địu bé lên nương."], "Tôi yêu quý thầy cô giáo.", "'đường' và 'nương' chứa vần 'ương'; câu 'Tôi yêu quý thầy cô giáo' không có."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “ênh”?", ["Cánh đồng lúa chín rộng mênh mông.", "Buổi sáng Lan đi đến trường.", "Tết trung thu có múa lân."], "Cánh đồng lúa chín rộng mênh mông.", "Tiếng 'mênh' chứa vần 'ênh'."),
    q("tieng_viet", 3, "Nhận diện vần trong câu", "Câu nào có tiếng chứa vần “ông”?", ["Nghỉ hè, bé đi tắm biển rất vui.", "Ngày chủ nhật bé đi công viên chơi.", "Con ong đang hút mật."], "Ngày chủ nhật bé đi công viên chơi.", "Tiếng 'công' chứa vần 'ông'."),
    q("tieng_viet", 3, "Sửa lỗi chính tả", "Trong câu “Đàn iến bay lượng trên trời.”, hai chữ viết sai cần sửa lại là:", ["yến — lượn", "yến — lượng", "iến — lượn"], "yến — lượn", "Viết đúng là: 'Đàn yến bay lượn trên trời.'"),
    q("tieng_viet", 3, "Sửa lỗi chính tả", "Trong câu “Đàn bò sứa ăn cỏ chên sườn đồi.”, hai chữ viết sai cần sửa lại là:", ["sữa — trên", "sửa — trên", "sữa — chên"], "sữa — trên", "Viết đúng là: 'Đàn bò sữa ăn cỏ trên sườn đồi.'"),
    q("tieng_viet", 3, "Sửa lỗi chính tả", "Trong câu “Buổi xáng ngủ dậy và đi đến chường.”, hai chữ viết sai cần sửa lại là:", ["sáng — trường", "xáng — trường", "sáng — chường"], "sáng — trường", "Viết đúng là: 'Buổi sáng ngủ dậy và đi đến trường.'"),
    q("tieng_viet", 3, "Sửa lỗi chính tả", "Trong câu “Anh em trong da đình phải iêu thương nhau.”, hai chữ viết sai cần sửa lại là:", ["gia — yêu", "ra — yêu", "gia — iêu"], "gia — yêu", "Viết đúng là: 'Anh em trong gia đình phải yêu thương nhau.'"),
    q("tieng_viet", 3, "Sửa lỗi chính tả", "Trong câu “Buổi tối, trúng em vui ka hát.”, hai chữ viết sai cần sửa lại là:", ["chúng — ca", "trúng — ca", "chúng — ka"], "chúng — ca", "Viết đúng là: 'Buổi tối, chúng em vui ca hát.'"),
    q("tieng_viet", 3, "Đọc hiểu đoạn văn", "Đọc đoạn văn: “Nhà bà có giàn gấc nhỏ mà thật sai quả. Bà quý giàn gấc, chăm bẵm kĩ lắm.” — Bà chăm bẵm giàn gấc như thế nào?", ["Chăm bẵm kĩ lắm.", "Ít khi tưới nước.", "Không để ý đến giàn gấc."], "Chăm bẵm kĩ lắm.", "Câu thứ 2 nêu rõ: 'Bà quý giàn gấc, chăm bẵm kĩ lắm.'"),
    q("tieng_viet", 3, "Đọc hiểu đoạn văn", "Đọc đoạn văn: “Hải và Việt chơi thả diều ở triền đê. Diều no gió bay cao vút.” — Hai bạn Hải và Việt chơi thả diều ở đâu?", ["Ở sân trường.", "Ở triền đê.", "Ở công viên."], "Ở triền đê.", "Câu đầu nêu rõ: 'Hải và Việt chơi thả diều ở triền đê.'"),
    q("tieng_viet", 3, "Đọc hiểu đoạn văn", "Đọc đoạn văn: “Để phòng bệnh, chúng ta phải rửa tay trước khi ăn. Cần rửa tay bằng xà phòng với nước sạch.” — Cần rửa tay bằng gì?", ["Bằng nước lạnh thôi.", "Bằng xà phòng với nước sạch.", "Lau bằng giấy khô."], "Bằng xà phòng với nước sạch.", "Đoạn văn nêu: 'Cần rửa tay bằng xà phòng với nước sạch.'"),
    q("tieng_viet", 3, "Đọc hiểu đoạn văn", "Đọc đoạn văn: “Thuở bé cá hồi sống ở sông. Lớn lên, cá hồi bơi ra biển để quen dần với nước mặn.” — Lớn lên cá hồi bơi ra đâu?", ["Bơi vào ao nhỏ.", "Bơi ra biển.", "Ở lại trong suối."], "Bơi ra biển.", "Câu thứ 2 nêu rõ: 'Lớn lên, cá hồi bơi ra biển để quen dần với nước mặn.'"),
]

def main():
    out_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "data", "hk1_exam_bank.json")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(QUESTIONS, f, ensure_ascii=False, indent=2)
    counts = {}
    for item in QUESTIONS:
        key = f"{item['subject']}_L{item['level']}"
        counts[key] = counts.get(key, 0) + 1
    print(f"✓ Đã xuất {len(QUESTIONS)} câu hỏi HK1 chuẩn xác ra {out_path}")
    print("Phân bổ:", counts)

if __name__ == "__main__":
    main()
