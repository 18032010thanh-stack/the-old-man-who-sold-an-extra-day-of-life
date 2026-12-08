# The Old Man Who Sold an Extra Day of Life · Bản dựng lại

## Đối chiếu mẫu trong ZIP

- `lightning/takes.ts` dùng nhiều key cho vị trí, hướng ngắm và lens trong một take. `lightning/stage.ts` khóa phản ứng và tương tác vào các mốc hành động.
- `glassdrop/takes.ts` dùng kích thước và vị trí đạo cụ để dựng cận cảnh. Cảnh cận vẫn giữ bàn tay hoặc mép đạo cụ khác để người xem hiểu vị trí.
- `lightning/look.ts` và `engine/render/Video.tsx` dùng ánh sáng, màu phản chiếu nhân vật, bóng tiếp xúc và chuyển cảnh theo diễn biến. `agents/judge-lightning-v45-preview.md` dùng ảnh chuỗi dày ở lần cắt và điểm va chạm.
- Bản trước lặp lại góc thẳng trước mặt, dùng nhiều mặt phẳng có màu gần nhau, để đồng hồ nổi che nhân vật và ít thể hiện phản ứng. Hình ảnh ở sân cuối còn quá giống quảng trường đầu.

## Nhịp dựng và điều kiện duyệt

| Khoảng giây | Hành động chính | Chỉ đạo hình và tiếng |
|---|---|---|
| 0–9 | Một đồng xu mua một ngày. Ngày chưa dùng có thể trao cho người khác. | Mở cận đồng xu, mở góc sang ông lão, rồi hai người và hướng chuyển tay. Kim loại chạm đúng lúc đồng xu xuống mặt bàn. |
| 9–18 | Vali tiền. Ông lão chỉ lấy một đồng và xoay đồng hồ. | Theo người giàu đến quầy, hạ góc để thấy tiền, cắt cận cổ tay và chỉ cho đồng hồ chiếm khung hình trong lúc xoay. |
| 18–27 | Người giàu tìm người mua hộ, bị từ chối và lấy hộp. | Toàn cảnh cho thấy hàng người, phản ứng từ chối lệch nhịp, rồi theo người chạy. Hộp rời bàn sau khi tay đã tới. |
| 27–36 | Bé cầu cứu. Cả nhóm tới phòng bệnh. | Camera hạ xuống ngang tầm bé rồi tái lập không gian với cửa và giường. Hạ nhạc trước lần chuyển ngày. |
| 36–45 | Ông lão trao ngày của mình. Tóc bạc thêm. | Giữ nguồn và đích của hiệu ứng trong cùng cảnh. Đến đích rồi mới đổi phản ứng người mẹ. Cận mặt ông lão để thấy cái giá phải trả. |
| 45–52 | Trả hộp, trao ngày đã mua, người mẹ đủ thời gian chờ mổ. | Giữ thứ tự hộp trước, đồng hồ sau. Dùng lại màu ánh sáng chuyển ngày. Đưa người mẹ trở lại vị trí chính trong khung hình. |
| 52–60 | Hai mẹ con cảm ơn. Quỹ hỗ trợ được mở. | Sân vườn sáng hơn, người đứng gần nhau hơn. Đồng xu cuối nhắc lại lần giao dịch mở đầu. |

## Thực thi và bàn giao

1. Ràng buộc nguồn theo SHA-256, giữ nguyên mẫu `oldman`, chữ và dấu câu. Timeline 60 giây chứa 235 mục `ESTIMATED`, mỗi frame có đúng một từ.
2. Dựng camera nhiều mốc, diễn xuất và đạo cụ, bối cảnh theo chiều sâu, ánh sáng theo cảnh. Tạo giọng và phối các lớp âm thanh trong thời lượng gốc.
3. Chạy preview 540 × 960 trên GitHub Actions. Soi contact sheet, dải frame quanh cảnh cắt và các hành động quan trọng. Khung hình phải cho thấy người đang làm gì, tay và vật phải có quan hệ rõ, và chữ phải nằm trong vùng an toàn.
4. Chạy final 1080 × 1920, 30 fps theo các đoạn liên tiếp. Ghép và đo video đã mã hóa, giữ các đoạn, bản phối và log QA ở artifact. Dùng lại các đoạn đạt nếu phải sửa khâu ghép.
5. Bàn giao MP4, timeline, contact sheet và QA trong thư mục dự án. Ghi rõ giới hạn của phần kiểm tra nghe và xem.
