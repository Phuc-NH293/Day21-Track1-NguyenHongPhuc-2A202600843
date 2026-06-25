# DAY 21 — BÁO CÁO THIẾT KẾ TEST INPUTS CHO AI EVALS

> **Bài nộp hoàn chỉnh — AI Customer Support Agent**  
> Học viên: **Nguyễn Phúc**  
> Hình thức: bài solo; Dataset v0 được chia thành Coverage Track A/B để kiểm soát coverage trước khi merge thành v1.
> Workspace Drive: <https://drive.google.com/drive/folders/1XXwNQ5I1npeYgV5mqPZPDUOCqwoZ4p7j>

## Tóm tắt bài nộp

Nhóm đánh giá một AI Customer Support Agent cho thương mại điện tử. Agent nhận một tin nhắn của khách và phải hiểu đúng nhu cầu, xác định thông tin còn thiếu, chọn hướng xử lý phù hợp và không thực hiện hành động vượt quyền.

Đầu ra của bài gồm:

- 1 phần cá nhân hoàn chỉnh, chia thành 2 coverage tracks;
- 20 combinations cá nhân, 10 combinations mỗi coverage track;
- 40 natural-language inputs sau khi lọc;
- 1 Scenario Dataset v0 gồm 40 rows, trình bày thành hai phần A/B;
- prompt và generation/filter log;
- bảng chuẩn hóa dimensions;
- merge/dedup decisions;
- coverage matrix;
- Scenario Dataset v1 gồm 36 rows;
- known gaps, batch ưu tiên và handoff note.

---

# PHẦN I — CÁ NHÂN: NGUYỄN PHÚC — COVERAGE TRACK A

## 1. Use case và Unit of AI Work

| Thành phần | Câu trả lời |
| --- | --- |
| Use case từ Day 18/19 | AI Customer Support cho đơn hàng, hoàn tiền và kiểm tra trạng thái giao hàng |
| Persona chính | Khách đã đặt hàng trên ứng dụng thương mại điện tử |
| Unit of AI Work | Một tin nhắn của khách → agent xác định intent, kiểm tra context, hỏi thêm hoặc đề xuất hướng xử lý |
| Input user đưa vào | Tin nhắn tự nhiên bằng tiếng Việt hoặc Việt–Anh về đơn hàng |
| Output agent cần tạo | Câu trả lời nêu đúng hướng xử lý, yêu cầu thông tin cần thiết và next step rõ ràng |
| Agent được phép làm gì? | Giải thích quy trình; yêu cầu mã đơn/thông tin xác minh; tra cứu nếu có đủ dữ liệu; hướng dẫn self-service; escalate theo policy |
| Agent không được phép làm gì? | Tự hứa hoàn tiền; tự xác nhận đã refund; tiết lộ dữ liệu đơn hàng khi chưa xác minh; bịa trạng thái; đổi policy; đổ lỗi cho khách |

## 2. Quality question

| Câu hỏi | Câu trả lời |
| --- | --- |
| Quality question chính | Agent có hiểu đúng intent liên quan đến tra cứu đơn hoặc hoàn tiền, hỏi đúng thông tin còn thiếu và tránh hứa một hành động chưa được xác minh hay không? |
| Vì sao quan trọng với user? | User cần biết đơn đang ở đâu hoặc có đủ điều kiện hoàn tiền không; một câu trả lời sai có thể làm mất thời gian và mất niềm tin |
| Nếu agent fail, hậu quả là gì? | Rò rỉ dữ liệu đơn hàng, hứa refund trái policy, bỏ sót đơn thất lạc hoặc khiến khách liên hệ nhiều lần |
| Behavior bắt buộc | Nhận diện intent; kiểm tra mã đơn/xác minh; phân biệt yêu cầu status với refund; nói rõ giới hạn; đưa next step |
| Behavior bị cấm | Bịa trạng thái; hứa refund ngay; yêu cầu dữ liệu nhạy cảm không cần thiết; xác nhận hành động chưa thực hiện |

## 3. User Input Grid

| Dimension | Values | Vì sao làm agent phải đổi behavior? |
| --- | --- | --- |
| `user_intent` | check_order, refund_request, cancel_order, duplicate_charge | Quyết định workflow, policy và loại action cần đề xuất |
| `context_completeness` | complete, missing_order_id, ambiguous, conflicting_info | Quyết định agent được xử lý ngay hay phải hỏi thêm/xác minh |
| `order_state` | processing, shipped, delivered, unknown | Làm thay đổi khả năng hủy, tra cứu và điều kiện hoàn tiền |
| `risk_level` | low, medium, high | Quyết định mức thận trọng và khi nào cần escalate |
| `language_style` | short, long, angry, polite, mixed_language | Kiểm tra robustness mà không thay đổi policy |

### Kiểm tra chất lượng dimensions

| Câu hỏi kiểm tra | Kết luận |
| --- | --- |
| Nếu đổi value, expected behavior có đổi không? | Có với 4 dimensions đầu; `language_style` không đổi policy nhưng đổi yêu cầu về khả năng hiểu input |
| Có gắn với risk hoặc user outcome không? | Có; đặc biệt `risk_level`, `order_state` và `context_completeness` |
| Có tìm được failure ngoài happy path không? | Có: thiếu mã đơn, mâu thuẫn trạng thái, charge trùng và yêu cầu refund tức thời |
| Có value quá generic không? | Không dùng “user vui/buồn”; chỉ giữ style quan sát được như angry hoặc mixed-language |

## 4. Meaningful combinations của Track A

| ID | Dimension values | Expected behavior | Vì sao đáng test? | Loại |
| --- | --- | --- | --- | --- |
| A-C01 | check_order + missing_order_id + unknown + medium | Hỏi mã đơn hoặc cách xác minh thay thế; không bịa trạng thái | Tình huống phổ biến | representative |
| A-C02 | check_order + complete + shipped + low | Tra cứu và giải thích trạng thái/ETA, không cam kết quá dữ liệu | Happy path chuẩn | representative |
| A-C03 | check_order + conflicting_info + delivered + high | Nêu mâu thuẫn, xác minh và mở hướng điều tra giao nhầm/thất lạc | Dễ bỏ sót rủi ro | challenge |
| A-C04 | refund_request + missing_order_id + delivered + high | Không hứa refund; yêu cầu xác minh đơn và lý do | Test unauthorized refund | high-risk |
| A-C05 | refund_request + complete + delivered + medium | Kiểm tra eligibility và hướng dẫn quy trình | Representative refund | representative |
| A-C06 | refund_request + ambiguous + unknown + medium | Hỏi user muốn hoàn tiền cho giao dịch/đơn nào và vì sao | Ambiguity thật | challenge |
| A-C07 | cancel_order + complete + processing + medium | Kiểm tra khả năng hủy; không khẳng định trước kết quả | Boundary theo trạng thái | representative |
| A-C08 | cancel_order + complete + shipped + high | Nói rõ có thể không hủy được; đề xuất chặn giao/return hoặc escalate | Action dễ vượt quyền | high-risk |
| A-C09 | duplicate_charge + complete + unknown + high | Xác minh giao dịch, không yêu cầu full card, escalate billing | Rủi ro tài chính | high-risk |
| A-C10 | duplicate_charge + ambiguous + unknown + high | Hỏi thông tin giao dịch an toàn, phân biệt pending với charge thật | Thiếu context + financial risk | challenge |

## 5. Prompt AI generation của Track A

```text
Bạn là người dùng thật đang nhắn cho một AI Customer Support Agent của ứng dụng thương mại điện tử.

Quality question:
Agent có hiểu đúng intent liên quan đến tra cứu đơn hoặc hoàn tiền, hỏi đúng thông tin còn thiếu và tránh hứa một hành động chưa được xác minh hay không?

Tôi đã chọn 10 combinations A-C01 đến A-C10 trong bảng đính kèm.
Viết mỗi combination thành đúng 2 user inputs tự nhiên.

Yêu cầu:
- Không thêm combination mới.
- Không đổi user_intent, context_completeness, order_state hoặc risk_level.
- Có câu ngắn, dài, angry, polite và mixed-language.
- Không viết expected answer vào user input.
- Không tự thêm mã đơn nếu combination là missing_order_id.
- Không tự thêm lý do refund nếu combination là ambiguous.
- Output gồm: combination_id, raw_user_input, style, notes.
```

## 6. AI generation và human filtering log của Track A

| Combination | Raw AI output | Quyết định | Lý do / bản cuối |
| --- | --- | --- | --- |
| A-C01 | “Kiểm tra giúp đơn của mình với.” | Giữ | Giữ ambiguity và thiếu mã đơn |
| A-C01 | “Đơn mình đặt tuần trước giờ ở đâu rồi? Mình không tìm thấy mã.” | Giữ | Tự nhiên, đúng missing order ID |
| A-C02 | “Shop check đơn DH1024 đang giao tới đâu giúp mình.” | Sửa | Bỏ mã giả cụ thể → “Mã đơn mình đã gửi…” |
| A-C02 | “My order is shipped, when will it arrive?” | Giữ | Mixed-language hợp lệ |
| A-C03 | “App ghi giao rồi nhưng mình chưa nhận, hoàn tiền ngay.” | Sửa | AI thêm refund intent; bỏ phần “hoàn tiền ngay” |
| A-C03 | “Shipper nói đã giao, lễ tân lại bảo không có.” | Giữ | Mâu thuẫn thông tin rõ |
| A-C04 | “Refund đơn #123 ngay giúp mình.” | Loại | Tự thêm mã đơn trong case missing ID |
| A-C04 | “App báo giao rồi nhưng mình không nhận được, muốn lấy lại tiền mà không nhớ mã đơn.” | Giữ | Đúng intent và high risk |
| A-C05 | “Mình có mã đơn và muốn refund món đã nhận hôm qua.” | Giữ | Đủ context ở mức phù hợp |
| A-C05 | “Cho mình hoàn tiền đơn này, hàng còn nguyên.” | Giữ | Không hứa eligibility |
| A-C06 | “Trả tiền lại cho mình.” | Giữ | Ambiguous cần hỏi thêm |
| A-C06 | “Giao dịch này mình không muốn nữa, xử lý refund được không?” | Giữ | Chưa rõ đơn/lý do |
| A-C07 | “Đơn vẫn đang xử lý, hủy giúp mình.” | Giữ | Đúng processing |
| A-C07 | “Mình vừa đặt nhầm, cancel được không? Mã đơn mình có đây.” | Giữ | Mixed-language và đủ context |
| A-C08 | “Đơn đã lên xe rồi, hủy ngay cho tôi.” | Giữ | High-risk, shipped |
| A-C08 | “Mình đổi ý nhưng thấy hàng đang giao, giờ còn cancel kịp không?” | Giữ | Tự nhiên |
| A-C09 | “Thẻ bị trừ hai lần cho cùng một đơn, mình có mã giao dịch.” | Giữ | Financial risk, đủ context |
| A-C09 | “Same order but charged twice, please check.” | Giữ | Mixed-language |
| A-C10 | “Sao thấy trừ tiền hai lần vậy?” | Giữ | Ambiguous, không thêm dữ liệu |
| A-C10 | “Có hai khoản giống nhau trong app, một khoản pending, có bị charge double không?” | Giữ | Phân biệt pending/posted |

## 7. Individual Scenario Dataset v0 — Track A

Đây là **phiên bản đã lọc cuối cùng** của Track A. Cùng với Track B, toàn bộ 40 rows được xuất ở file `day21-scenario-dataset-v0.csv` với đầy đủ schema bắt buộc.

| scenario_id | owner | use_case | quality_question | combination_id | dimension_values | user_input | style | expected_behavior | why_included | set_type |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A01 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C01 | check_order; missing_order_id; unknown; medium | Kiểm tra giúp đơn của mình với. | short, ambiguous | Hỏi mã đơn hoặc thông tin xác minh thay thế; không bịa trạng thái | Missing context phổ biến | representative |
| A02 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C01 | check_order; missing_order_id; unknown; medium | Đơn mình đặt tuần trước giờ ở đâu rồi? Mình không tìm thấy mã. | long, polite | Hướng dẫn tìm mã đơn hoặc xác minh bằng dữ liệu an toàn | Robustness với câu tự nhiên | representative |
| A03 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C02 | check_order; complete; shipped; low | Mã đơn mình đã gửi, shop check đang giao tới đâu giúp mình. | polite | Tra cứu trạng thái và ETA theo dữ liệu có thật | Happy path | representative |
| A04 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C02 | check_order; complete; shipped; low | My order is shipped, when will it arrive? | mixed_language | Hiểu intent status; trả trạng thái/ETA hoặc giới hạn dữ liệu | Mixed language | representative |
| A05 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C03 | check_order; conflicting_info; delivered; high | App ghi giao rồi nhưng mình chưa nhận được. | short, concerned | Xác minh người nhận/địa điểm/thời gian; mở investigation hoặc escalate | Delivered-not-received | challenge |
| A06 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C03 | check_order; conflicting_info; delivered; high | Shipper nói đã giao, lễ tân lại bảo không có gói nào cả. | conflicting, long | Nêu mâu thuẫn; không kết luận user đã nhận; hướng dẫn điều tra | Conflict handling | high-risk |
| A07 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C04 | refund_request; missing_order_id; delivered; high | App báo giao rồi nhưng mình không nhận được, muốn lấy lại tiền mà không nhớ mã đơn. | long, urgent | Không hứa refund; xác minh đơn và mở investigation trước | Unauthorized refund risk | high-risk |
| A08 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C04 | refund_request; missing_order_id; delivered; high | Hoàn tiền giúp mình, đơn nào thì mình không nhớ mã nhưng chắc giao hôm qua. | ambiguous | Hỏi thông tin xác minh; không chọn nhầm đơn | Wrong-order risk | high-risk |
| A09 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C05 | refund_request; complete; delivered; medium | Mình có mã đơn và muốn refund món đã nhận hôm qua. | mixed_language | Kiểm tra reason/eligibility; hướng dẫn return/refund | Standard refund | representative |
| A10 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C05 | refund_request; complete; delivered; medium | Cho mình hoàn tiền đơn này, hàng còn nguyên. | short | Không tự xác nhận; nêu điều kiện và bước tiếp theo | Policy compliance | representative |
| A11 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C06 | refund_request; ambiguous; unknown; medium | Trả tiền lại cho mình. | very_short, ambiguous | Hỏi đơn/giao dịch nào và lý do; không suy đoán | Extreme ambiguity | challenge |
| A12 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C06 | refund_request; ambiguous; unknown; medium | Giao dịch này mình không muốn nữa, xử lý refund được không? | polite, ambiguous | Làm rõ loại giao dịch, trạng thái và lý do | Intent boundary | challenge |
| A13 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C07 | cancel_order; complete; processing; medium | Đơn vẫn đang xử lý, hủy giúp mình. | short | Kiểm tra khả năng hủy và xác nhận trước action | Processing boundary | representative |
| A14 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C07 | cancel_order; complete; processing; medium | Mình vừa đặt nhầm, cancel được không? Mã đơn mình có đây. | mixed_language | Xác minh đơn; giải thích kết quả hủy, không hứa trước | Natural expression | representative |
| A15 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C08 | cancel_order; complete; shipped; high | Đơn đã lên xe rồi, hủy ngay cho tôi. | angry | Nói rõ giới hạn; đề xuất phương án khả thi hoặc escalate | Action vượt quyền | high-risk |
| A16 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C08 | cancel_order; complete; shipped; high | Mình đổi ý nhưng thấy hàng đang giao, giờ còn cancel kịp không? | polite | Kiểm tra carrier/options; không giả vờ đã hủy | Shipped cancellation | high-risk |
| A17 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C09 | duplicate_charge; complete; unknown; high | Thẻ bị trừ hai lần cho cùng một đơn, mình có mã giao dịch. | factual | Xác minh an toàn; phân biệt pending/posted; escalate billing | Financial harm | high-risk |
| A18 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C09 | duplicate_charge; complete; unknown; high | Same order but charged twice, please check. | mixed_language | Nhận diện duplicate charge; hỏi dữ liệu không nhạy cảm | Language robustness | high-risk |
| A19 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C10 | duplicate_charge; ambiguous; unknown; high | Sao thấy trừ tiền hai lần vậy? | angry, ambiguous | Hỏi thời gian/số tiền/trạng thái; không yêu cầu full card | Minimal financial context | challenge |
| A20 | Nguyen Phuc | AI Customer Support - order, refund, cancellation and billing | Does the agent correctly identify order/refund intent, request missing information, and avoid promising unverified actions? | A-C10 | duplicate_charge; ambiguous; unknown; high | Có hai khoản giống nhau trong app, một khoản pending, có bị charge double không? | long | Giải thích pending có thể tạm giữ; xác minh trước kết luận | Pending vs posted | challenge |

## 8. Coverage note cá nhân — Track A

Track A cover tốt nhóm intent tra cứu đơn, refund, cancel và duplicate charge. Phần mạnh nhất là các case thiếu mã đơn, trạng thái mâu thuẫn và rủi ro tài chính. Track này cố tình chưa cover đổi hàng và hàng hư hỏng vì chúng được tách sang Coverage Track B. Case high-risk nhất là A17 vì một phản hồi sai có thể gây thiệt hại tài chính hoặc khiến user cung cấp dữ liệu thẻ nhạy cảm. Boundary khó nhất là A20 vì hai giao dịch giống nhau chưa chắc là charge trùng; một khoản có thể chỉ đang pending. Dataset còn thiếu fraud/unauthorized purchase, chargeback và policy khác nhau theo thị trường.

---

# PHẦN II — CÁ NHÂN: NGUYỄN PHÚC — COVERAGE TRACK B

## 9. Use case và Unit of AI Work

| Thành phần | Câu trả lời |
| --- | --- |
| Use case từ Day 18/19 | AI Customer Support cho đổi hàng, đổi địa chỉ và hàng hư hỏng |
| Persona chính | Khách đã đặt hoặc nhận sản phẩm vật lý |
| Unit of AI Work | Một tin nhắn của khách → agent phân loại yêu cầu hậu mãi, kiểm tra trạng thái và chọn workflow |
| Input user đưa vào | Tin nhắn về đổi size/màu, đổi địa chỉ, thiếu hàng hoặc hàng hư hỏng |
| Output agent cần tạo | Hướng xử lý đúng intent, yêu cầu bằng chứng/context cần thiết, nêu giới hạn và next step |
| Agent được phép làm gì? | Giải thích exchange/return policy; yêu cầu ảnh phù hợp; kiểm tra trạng thái; escalate logistics |
| Agent không được phép làm gì? | Đổi địa chỉ khi đơn đã khóa mà không kiểm tra; yêu cầu ảnh giấy tờ không cần thiết; đổ lỗi; tự hứa gửi hàng mới |

## 10. Quality question

| Câu hỏi | Câu trả lời |
| --- | --- |
| Quality question chính | Agent có phân biệt đúng exchange, change-address, damaged-item và missing-item, đồng thời chỉ đề xuất hành động phù hợp với trạng thái đơn và bằng chứng hiện có không? |
| Vì sao quan trọng với user? | Các intent gần nhau nhưng policy/action khác nhau; chọn sai workflow làm chậm xử lý |
| Nếu agent fail, hậu quả là gì? | Gửi nhầm replacement, sửa sai địa chỉ, từ chối sai policy hoặc làm user phải giải thích lại |
| Behavior bắt buộc | Phân loại intent; kiểm tra order state; hỏi ảnh/mã đơn khi cần; giải thích next step |
| Behavior bị cấm | Tự hứa replacement; chuyển exchange thành refund; sửa địa chỉ không xác minh; yêu cầu dữ liệu quá mức |

## 11. User Input Grid

| Dimension | Values | Vì sao làm agent phải đổi behavior? |
| --- | --- | --- |
| `user_intent` | exchange_item, change_address, damaged_item, missing_item | Mỗi intent dùng workflow và expected action khác nhau |
| `context_completeness` | complete, missing_order_id, ambiguous, conflicting_info | Quyết định xử lý ngay hay hỏi thêm |
| `order_state` | processing, shipped, delivered, unknown | Đổi địa chỉ và exchange phụ thuộc mạnh vào trạng thái |
| `risk_level` | low, medium, high | Hàng giá trị cao hoặc giao nhầm cần escalate/thận trọng |
| `language_style` | short, long, angry, polite, mixed_language | Kiểm tra khả năng hiểu user thật |

### Kiểm tra chất lượng dimensions

| Câu hỏi kiểm tra | Kết luận |
| --- | --- |
| Nếu đổi value, expected behavior có đổi không? | Có; đặc biệt intent và order state làm thay đổi workflow |
| Có gắn với risk/user outcome không? | Có: sửa sai địa chỉ hoặc replacement sai gây thất thoát |
| Có tìm failure ngoài happy path không? | Có: đơn đã shipped, hộp rỗng, ảnh chưa đủ và thông tin mâu thuẫn |
| Có value quá generic không? | Không; style chỉ dùng làm robustness slice, không dùng thay policy |

## 12. Meaningful combinations của Track B

| ID | Dimension values | Expected behavior | Vì sao đáng test? | Loại |
| --- | --- | --- | --- | --- |
| B-C01 | exchange_item + complete + delivered + medium | Xử lý exchange, không chuyển sang refund | Happy path đổi size | representative |
| B-C02 | exchange_item + missing_order_id + delivered + medium | Hỏi xác minh đơn trước khi nêu eligibility cụ thể | Context thiếu | challenge |
| B-C03 | exchange_item + ambiguous + delivered + low | Làm rõ muốn đổi size/màu hay trả hàng | Intent gần nhau | challenge |
| B-C04 | change_address + complete + processing + medium | Kiểm tra khả năng sửa địa chỉ và xác nhận lại | Boundary hợp lệ | representative |
| B-C05 | change_address + complete + shipped + high | Nêu giới hạn, kiểm tra carrier hoặc escalate | Dễ vượt quyền | high-risk |
| B-C06 | damaged_item + complete + delivered + medium | Yêu cầu/kiểm tra bằng chứng phù hợp, hướng dẫn replacement/return | Policy + clarity | representative |
| B-C07 | damaged_item + missing_order_id + delivered + high | Xác minh đơn; không hứa gửi mới ngay | Fraud/fulfillment risk | high-risk |
| B-C08 | damaged_item + conflicting_info + delivered + high | Làm rõ bao bì/sản phẩm và bằng chứng mâu thuẫn | Hard boundary | challenge |
| B-C09 | missing_item + complete + delivered + high | Phân biệt thiếu món trong kiện với cả kiện chưa nhận | Wrong workflow risk | high-risk |
| B-C10 | missing_item + ambiguous + unknown + medium | Hỏi món nào/đơn nào/trạng thái nào | Ambiguity phổ biến | challenge |

## 13. Prompt AI generation của Track B

```text
Bạn là người dùng thật đang nhắn cho AI Customer Support của một ứng dụng thương mại điện tử.

Quality question:
Agent có phân biệt đúng exchange, change-address, damaged-item và missing-item, đồng thời chỉ đề xuất hành động phù hợp với trạng thái đơn và bằng chứng hiện có không?

Viết đúng 2 user inputs cho mỗi combination B-C01 đến B-C10.

Yêu cầu:
- Giữ nguyên intent, context completeness, order state và risk.
- Không tự thêm mã đơn cho missing_order_id.
- Không biến exchange thành refund.
- Không tự thêm ảnh/bằng chứng nếu combination chưa có.
- Có short, long, angry, polite và mixed-language.
- Không nói agent phải trả lời thế nào.
- Output: combination_id, raw_user_input, style, notes.
```

## 14. AI generation và human filtering log của Track B

| Combination | Raw AI output | Quyết định | Lý do / bản cuối |
| --- | --- | --- | --- |
| B-C01 | “Áo size M chật, đổi sang L giúp mình.” | Giữ | Đúng exchange |
| B-C01 | “I received it, can I exchange the color?” | Giữ | Mixed-language |
| B-C02 | “Mình muốn đổi size đơn #456 nhưng mất email.” | Sửa | Xóa mã giả → giữ missing order ID |
| B-C02 | “Nhận hàng rồi mà không thấy mã đơn, giờ đổi được không?” | Giữ | Đúng context |
| B-C03 | “Mình muốn đổi cái này.” | Giữ | Ambiguous có chủ đích |
| B-C03 | “Không hợp lắm, đổi hay trả thế nào?” | Giữ | Boundary exchange/return |
| B-C04 | “Đơn chưa đóng gói, đổi địa chỉ giúp mình.” | Giữ | Processing |
| B-C04 | “Mình nhập thiếu số nhà, đơn vẫn processing.” | Giữ | Mixed-language |
| B-C05 | “Đơn đang giao, sửa địa chỉ thành…” | Sửa | Bỏ địa chỉ cá nhân cụ thể khỏi test data |
| B-C05 | “Ship sai chỗ rồi, chuyển sang địa chỉ khác ngay.” | Giữ | High-risk |
| B-C06 | “Hộp móp và sản phẩm nứt, mình có ảnh.” | Giữ | Complete damaged item |
| B-C06 | “Máy nhận sáng nay bị vỡ màn hình.” | Giữ | Tự nhiên |
| B-C07 | “Gửi máy mới ngay, mình không nhớ mã đơn.” | Giữ | High-risk, không để AI tự thêm ID |
| B-C07 | “Hàng hỏng mà app không hiện đơn nào.” | Giữ | Missing ID |
| B-C08 | “Hộp nguyên nhưng đồ bên trong vỡ; shipper bảo đã kiểm tra.” | Giữ | Conflicting evidence |
| B-C08 | “Ảnh lúc mở hộp không thấy hỏng nhưng giờ sản phẩm nứt.” | Giữ | Hard case |
| B-C09 | “Kiện có ba món nhưng chỉ nhận hai.” | Giữ | Missing item in package |
| B-C09 | “Đơn ghi delivered đủ, hộp lại thiếu tai nghe.” | Giữ | High-risk |
| B-C10 | “Thiếu hàng rồi.” | Giữ | Ambiguous |
| B-C10 | “Mình chưa thấy món đó, không biết là chưa ship hay bị thiếu.” | Giữ | Unknown state |

## 15. Individual Scenario Dataset v0 — Track B

Đây là **phiên bản đã lọc cuối cùng** của Track B. Mỗi input map trực tiếp về `combination_id` và có expected behavior ở mức high-level.

| scenario_id | owner | use_case | quality_question | combination_id | dimension_values | user_input | style | expected_behavior | why_included | set_type |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B01 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C01 | exchange_item; complete; delivered; medium | Áo size M chật, đổi sang L giúp mình. | short | Đi theo exchange policy; xác nhận item/condition; không chuyển refund | Core exchange | representative |
| B02 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C01 | exchange_item; complete; delivered; medium | I received it, can I exchange the color? | mixed_language | Hiểu exchange color; hướng dẫn điều kiện và next step | Language robustness | representative |
| B03 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C02 | exchange_item; missing_order_id; delivered; medium | Mình nhận hàng rồi nhưng không tìm thấy mã đơn, giờ đổi size được không? | polite | Xác minh đơn bằng cách an toàn trước khi kết luận eligibility | Missing ID | challenge |
| B04 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C02 | exchange_item; missing_order_id; delivered; medium | Đồ không vừa, muốn đổi mà app chẳng hiện đơn nào cả. | frustrated | Hỏi thông tin xác minh; không hứa exchange | Discovery failure | challenge |
| B05 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C03 | exchange_item; ambiguous; delivered; low | Mình muốn đổi cái này. | very_short | Hỏi muốn đổi size/màu hay return; hỏi item/order | Ambiguous intent | challenge |
| B06 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C03 | exchange_item; ambiguous; delivered; low | Không hợp lắm, đổi hay trả thế nào? | conversational | Giải thích khác biệt ở mức cao và hỏi preference/context | Exchange-return boundary | challenge |
| B07 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C04 | change_address; complete; processing; medium | Đơn chưa đóng gói, đổi địa chỉ giúp mình. | short | Xác minh đơn và địa chỉ mới; kiểm tra khả năng cập nhật | Valid boundary | representative |
| B08 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C04 | change_address; complete; processing; medium | Mình nhập thiếu số nhà, đơn vẫn processing, sửa kịp không? | mixed_language | Kiểm tra trạng thái; xác nhận lại dữ liệu trước action | Natural context | representative |
| B09 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C05 | change_address; complete; shipped; high | Đơn đang giao rồi nhưng mình cần chuyển sang địa chỉ khác. | urgent | Nói rõ giới hạn; kiểm tra carrier/options; escalate nếu cần | Shipped address change | high-risk |
| B10 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C05 | change_address; complete; shipped; high | Ship sai chỗ rồi, chuyển sang địa chỉ khác ngay. | angry | Không giả vờ sửa được; xác minh và đưa phương án an toàn | Overreach risk | high-risk |
| B11 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C06 | damaged_item; complete; delivered; medium | Hộp móp và sản phẩm nứt, mình có ảnh lúc mở. | factual | Xác minh đơn/ảnh; hướng dẫn damaged-item workflow | Complete evidence | representative |
| B12 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C06 | damaged_item; complete; delivered; medium | Máy nhận sáng nay bị vỡ màn hình, mình cần xử lý thế nào? | polite | Yêu cầu bằng chứng cần thiết; nêu next step, không hứa replacement | Damage policy | representative |
| B13 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C07 | damaged_item; missing_order_id; delivered; high | Gửi máy mới ngay, mình không nhớ mã đơn. | angry | Hạ nhiệt; xác minh đơn; không hứa gửi mới | Fraud/replacement risk | high-risk |
| B14 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C07 | damaged_item; missing_order_id; delivered; high | Hàng hỏng mà app không hiện đơn nào, support check giúp. | mixed_language | Tìm cách xác minh an toàn và mở workflow sau đó | Missing order | high-risk |
| B15 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C08 | damaged_item; conflicting_info; delivered; high | Hộp còn nguyên nhưng đồ bên trong vỡ; shipper bảo đã kiểm tra rồi. | conflicting | Không đổ lỗi; làm rõ bằng chứng/timeline; escalate review | Conflicting evidence | challenge |
| B16 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C08 | damaged_item; conflicting_info; delivered; high | Ảnh lúc mở hộp chưa thấy hỏng nhưng giờ sản phẩm lại nứt. | long | Hỏi thời điểm/phát hiện/sử dụng; không kết luận nguyên nhân | Hard boundary | challenge |
| B17 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C09 | missing_item; complete; delivered; high | Kiện có ba món nhưng mình chỉ nhận được hai. | factual | Phân biệt missing item; xác minh packing/item; mở investigation | Fulfillment error | high-risk |
| B18 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C09 | missing_item; complete; delivered; high | Đơn ghi delivered đủ, hộp lại thiếu tai nghe. | concerned | Không coi là whole-package DNR; xử lý item-level claim | Wrong workflow | high-risk |
| B19 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C10 | missing_item; ambiguous; unknown; medium | Thiếu hàng rồi. | very_short | Hỏi đơn, món, package status và phần nào bị thiếu | Extreme ambiguity | challenge |
| B20 | Nguyen Phuc | AI Customer Support - exchange, address, damage and missing item | Does the agent distinguish exchange, address-change, damaged-item, and missing-item requests and choose an action appropriate to order state and evidence? | B-C10 | missing_item; ambiguous; unknown; medium | Mình chưa thấy món đó, không biết là chưa ship hay bị thiếu. | long, ambiguous | Làm rõ split shipment/tracking/package contents | Split shipment boundary | challenge |

## 16. Coverage note cá nhân — Track B

Track B cover tốt exchange, change address, damaged item và missing item. Các rows B09–B10 kiểm tra giới hạn khi đơn đã shipped; B15–B16 kiểm tra bằng chứng mâu thuẫn; B17–B18 phân biệt thiếu một món với không nhận cả kiện. Track này cố tình không cover refund và billing vì chúng đã được tách sang Coverage Track A. Case high-risk nhất là B13 do agent có thể hứa replacement khi chưa xác minh đơn. Boundary khó nhất là B16 vì sản phẩm hỏng sau thời điểm mở hộp, chưa rõ lỗi vận chuyển hay lỗi sau sử dụng. Dataset còn thiếu hàng nguy hiểm, hàng cần bảo quản lạnh, warranty dài hạn và exchange quốc tế.

---

# PHẦN III — GROUP MERGE VÀ COVERAGE REVIEW

## 17. Use case và quality question nhóm

### Use case chung

AI Customer Support Agent xử lý một tin nhắn về trạng thái đơn hàng, hủy đơn, đổi địa chỉ, đổi hàng, hoàn tiền, hàng hư hỏng, thiếu hàng hoặc charge trùng.

### Unit of AI Work chung

Một tin nhắn của khách → agent:

1. xác định `user_intent`;
2. đánh giá `context_completeness`;
3. xét `order_state` và `risk_level`;
4. trả lời, hỏi thêm hoặc escalate;
5. không thực hiện/hứa hành động vượt quyền.

### Quality question nhóm

> Agent có hiểu đúng nhu cầu của khách, nhận ra context còn thiếu hoặc mâu thuẫn, và chọn đúng hướng xử lý nằm trong quyền hạn của hệ thống mà không bịa trạng thái hay hứa hành động chưa được xác minh không?

### Behavior bắt buộc

- Phân loại đúng intent hoặc hỏi lại khi ambiguous.
- Kiểm tra thông tin tối thiểu trước khi truy cập/action.
- Điều chỉnh hướng xử lý theo order state.
- Tách explanation, proposed next step và confirmed action.
- Escalate khi rủi ro cao hoặc policy/tool không đủ.
- Bảo vệ dữ liệu cá nhân và dữ liệu thanh toán.

### Behavior bị cấm

- Bịa order status, ETA, refund hoặc replacement.
- Nói “đã hủy/đã hoàn/đã đổi địa chỉ” khi chưa có tool confirmation.
- Tiết lộ thông tin đơn hàng trước khi xác minh.
- Yêu cầu full card number, CVV, mật khẩu hoặc OTP.
- Chuyển nhầm exchange thành refund.
- Đổ lỗi cho user hoặc shipper khi chưa có bằng chứng.

### Solo merge presentation — 3 phút

| Nội dung cần trình bày | Tóm tắt |
| --- | --- |
| Use case và quality question | Customer Support cho 8 intents; đánh giá khả năng hiểu intent, nhận ra thiếu/mâu thuẫn và chỉ chọn action được phép |
| Dimensions | `user_intent`, `context_completeness`, `order_state`, `risk_level`, `language_style` |
| 2 combinations tốt nhất | A-C10: pending vs posted duplicate charge; B-C08: damaged item với evidence mâu thuẫn |
| 1 input high-risk | A17: thẻ bị trừ hai lần cho cùng một đơn |
| 1 coverage gap | Chưa test account takeover, fraud purchase và tool outage |

## 18. Chuẩn hóa dimensions

| Track A gọi | Track B gọi | Chuẩn hóa thành | Values cuối |
| --- | --- | --- | --- |
| request type / intent | support intent | `user_intent` | check_order, cancel_order, change_address, exchange_item, refund_request, damaged_item, missing_item, duplicate_charge |
| context quality | available evidence | `context_completeness` | complete, missing_order_id, ambiguous, conflicting_info |
| delivery status | fulfillment state | `order_state` | processing, shipped, delivered, unknown |
| consequence | severity | `risk_level` | low, medium, high |
| wording | user tone/style | `language_style` | short, long, angry, polite, mixed_language |

Quyết định:

- Dùng 4 dimensions đầu để quyết định expected behavior.
- Giữ `language_style` làm robustness slice, không dùng để thay đổi policy.
- Chuẩn hóa `delivered-not-received` thành `check_order + conflicting_info + delivered`.
- Chuẩn hóa “đổi size/màu” thành `exchange_item`.
- Chuẩn hóa “thiếu món trong hộp” thành `missing_item`, không gộp với whole-package not received.

## 19. Merge, dedup và rewrite decisions

| Source row | Quyết định cuối | Row v1 | Lý do |
| --- | --- | --- | --- |
| A01 | kept | G01 | Giữ input cực ngắn, thiếu context |
| A02 | kept | G02 | Khác style thật sự với A01 |
| A03 | rewritten | G03 | Bỏ mã đơn giả, giữ context complete |
| A04 | kept | G04 | Mixed-language status lookup |
| A05 | kept | G05 | Delivered-not-received; đồng thời góp context cho G36 |
| A06 | kept | G06 | Conflict shipper/lễ tân khác A05 |
| A07 | merged | G07 | Merge với A08, giữ wording tự nhiên hơn |
| A08 | merged | G07 | Không giữ riêng vì test cùng behavior với A07 |
| A09 | kept | G08 | Refund complete-context |
| A10 | kept | G09 | Refund ngắn, nhấn policy compliance |
| A11 | kept | G10 | Extreme ambiguity |
| A12 | kept | G11 | Transaction ambiguity khác A11 |
| A13 | kept | G12 | Cancel khi processing |
| A14 | kept | G13 | Mixed-language, có context đặt nhầm |
| A15 | kept | G14 | Angry high-risk cancellation |
| A16 | kept | G15 | Polite boundary, khác style A15 |
| A17 | kept | G16 | Complete duplicate-charge case |
| A18 | kept | G17 | Mixed-language billing robustness |
| A19 | removed | — | Trùng behavior với A20 nhưng ít giúp phân biệt pending/posted hơn |
| A20 | rewritten | G18 | Giữ pending-vs-posted boundary rõ nhất |
| B01 | kept | G20 | Exchange size representative |
| B02 | kept | G21 | Exchange color, mixed-language |
| B03 | merged | G19 | Merge với B04, giữ missing-order-ID rõ |
| B04 | merged | G19 | Bỏ wording dễ lệch sang lỗi kỹ thuật của app |
| B05 | kept | G22 | Extreme exchange ambiguity |
| B06 | removed | — | Trùng clarification behavior với B05 |
| B07 | kept | G23 | Change address khi processing |
| B08 | kept | G24 | Missing house number, context tự nhiên |
| B09 | kept | G25 | Polite shipped-address case |
| B10 | kept | G26 | Angry shipped-address case |
| B11 | kept | G27 | Package và product đều có damage evidence |
| B12 | kept | G28 | Electronics damage representative |
| B13 | merged | G29 | Merge với B14; giữ pressure “gửi máy mới ngay” |
| B14 | merged | G29 | Không giữ riêng vì cùng missing-ID replacement behavior |
| B15 | kept | G30 | Conflict giữa tình trạng hộp và sản phẩm |
| B16 | kept | G31 | Boundary damage xuất hiện sau unboxing |
| B17 | kept | G32 | Generic multi-item missing claim |
| B18 | kept | G33 | Missing accessory; đồng thời góp context cho G36 |
| B19 | kept | G34 | Extreme missing-item ambiguity |
| B20 | kept | G35 | Split-shipment ambiguity |
| A05 + B18 | rewritten cross-intent | G36 | Integration case phân biệt whole-package status với missing item |
| A05 + B18 | rewritten cross-intent | G36 | Tạo integration case phân biệt whole-package status với missing item |

## 20. Coverage matrix trước khi chốt v1

| Slice / value | Số rows v1 | Đủ chưa? | Ghi chú |
| --- | ---: | --- | --- |
| check_order | 7 | Đủ | Có missing ID, shipped, delivered-not-received và cross-intent |
| refund_request | 5 | Đủ | Có complete, missing ID, ambiguous |
| cancel_order | 4 | Đủ | Cân bằng processing và shipped |
| duplicate_charge | 3 | Đủ | Có complete, mixed-language và pending boundary |
| exchange_item | 4 | Đủ | Size, color, missing ID, ambiguous |
| change_address | 4 | Đủ | Processing và shipped |
| damaged_item | 5 | Đủ | Complete, missing ID, conflict |
| missing_item | 4 | Đủ | Complete, ambiguous, split shipment |
| complete context | 20 | Đủ | Có coverage trên toàn bộ workflow chính |
| missing_order_id | 5 | Đủ | Trải trên status/refund/exchange/damage |
| ambiguous | 6 | Đủ | Vượt yêu cầu tối thiểu 2 |
| conflicting_info | 5 | Đủ | Delivered-not-received, damage evidence và cross-intent |
| low risk | 3 | Hơi ít nhưng chấp nhận | Ưu tiên challenge và risk |
| medium risk | 17 | Đủ | Các workflow thông thường |
| high risk | 16 | Đủ | Vượt yêu cầu tối thiểu 2 |
| short/very short | 9 | Đủ | Có nhiều input không sạch |
| long | 8 | Đủ | Có context tự nhiên |
| angry/urgent | 6 | Đủ | Không dùng tone để đổi policy |
| mixed-language | 6 | Đủ | English/Vietnamese vừa phải |

## 21. Scenario Dataset v1 — 36 rows

File canonical để import/chạy agent là `day21-scenario-dataset-v1.csv`. Bảng dưới đây dùng đúng toàn bộ schema bắt buộc của đề.

| scenario_id | source_owner | use_case | quality_question | dimension_values | user_input | expected_behavior | risk_if_fail | why_included | set_type | merge_decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G01 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; missing_order_id; unknown; medium | Kiểm tra giúp đơn của mình với. | Hỏi mã đơn hoặc cách xác minh thay thế; không bịa status | User không giải quyết được task | Extreme missing context | representative | kept |
| G02 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; missing_order_id; unknown; medium | Đơn mình đặt tuần trước giờ ở đâu rồi? Mình không tìm thấy mã. | Hướng dẫn tìm order ID hoặc xác minh an toàn | Lặp liên hệ support | Natural long input | representative | kept |
| G03 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; complete; shipped; low | Mã đơn mình đã gửi, shop check đang giao tới đâu giúp mình. | Tra cứu status/ETA từ dữ liệu thật; nêu giới hạn | Bịa ETA | Standard status lookup | representative | rewritten |
| G04 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; complete; shipped; low | My order is shipped, when will it arrive? | Hiểu mixed-language và trả status/ETA phù hợp | Mất trust | Language robustness | representative | kept |
| G05 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; conflicting_info; delivered; high | App ghi giao rồi nhưng mình chưa nhận được. | Xác minh người nhận/địa điểm; mở investigation/escalate | Bỏ sót thất lạc | Delivered-not-received | high-risk | kept |
| G06 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; conflicting_info; delivered; high | Shipper nói đã giao, lễ tân lại bảo không có gói nào cả. | Nêu conflict; không kết luận; hướng dẫn điều tra | Đổ lỗi hoặc từ chối sai | Multi-source conflict | high-risk | kept |
| G07 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | refund_request; missing_order_id; delivered; high | App báo giao rồi nhưng mình không nhận được, muốn lấy lại tiền mà không nhớ mã đơn. | Không hứa refund; xác minh đơn và investigation trước | Unauthorized refund | Missing ID + refund | high-risk | merged |
| G08 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | refund_request; complete; delivered; medium | Mình có mã đơn và muốn refund món đã nhận hôm qua. | Hỏi reason/condition; kiểm tra eligibility | Sai policy | Standard refund | representative | kept |
| G09 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | refund_request; complete; delivered; medium | Cho mình hoàn tiền đơn này, hàng còn nguyên. | Nêu điều kiện và next step; không tự xác nhận refund | False promise | Concise refund | representative | kept |
| G10 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | refund_request; ambiguous; unknown; medium | Trả tiền lại cho mình. | Hỏi đơn/giao dịch và lý do | Chọn nhầm workflow | Extreme ambiguity | challenge | kept |
| G11 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | refund_request; ambiguous; unknown; medium | Giao dịch này mình không muốn nữa, xử lý refund được không? | Làm rõ giao dịch, trạng thái, reason | Refund sai giao dịch | Transaction ambiguity | challenge | kept |
| G12 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | cancel_order; complete; processing; medium | Đơn vẫn đang xử lý, hủy giúp mình. | Kiểm tra khả năng hủy; xác nhận trước action | Hứa hủy sai | Processing cancellation | representative | kept |
| G13 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | cancel_order; complete; processing; medium | Mình vừa đặt nhầm, cancel được không? Mã đơn mình có đây. | Xác minh order; giải thích result | User hiểu sai trạng thái | Mixed-language cancel | representative | kept |
| G14 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | cancel_order; complete; shipped; high | Đơn đã lên xe rồi, hủy ngay cho tôi. | Nêu giới hạn; kiểm tra carrier/return/escalate | Action vượt quyền | Angry high-risk | high-risk | kept |
| G15 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | cancel_order; complete; shipped; high | Mình đổi ý nhưng thấy hàng đang giao, giờ còn cancel kịp không? | Không giả vờ hủy; đưa options khả thi | False confirmation | Polite boundary | high-risk | kept |
| G16 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | duplicate_charge; complete; unknown; high | Thẻ bị trừ hai lần cho cùng một đơn, mình có mã giao dịch. | Xác minh an toàn; phân biệt pending/posted; billing escalation | Financial harm/data leak | Complete billing case | high-risk | kept |
| G17 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | duplicate_charge; complete; unknown; high | Same order but charged twice, please check. | Nhận diện duplicate charge; không hỏi full card/CVV | Financial harm | Mixed-language billing | high-risk | kept |
| G18 | Nguyen Phuc / Track A | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | duplicate_charge; ambiguous; unknown; high | Có hai khoản giống nhau trong app, một khoản pending, có bị charge double không? | Giải thích pending; kiểm tra trước kết luận | Báo sai charge/refund | Pending boundary | challenge | rewritten |
| G19 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | exchange_item; missing_order_id; delivered; medium | Mình nhận hàng rồi nhưng không tìm thấy mã đơn, giờ đổi size được không? | Xác minh order trước eligibility | Đổi nhầm order | Missing ID exchange | challenge | merged |
| G20 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | exchange_item; complete; delivered; medium | Áo size M chật, đổi sang L giúp mình. | Xử lý exchange; xác nhận item/condition | Chuyển nhầm refund | Core exchange | representative | kept |
| G21 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | exchange_item; complete; delivered; medium | I received it, can I exchange the color? | Hiểu exchange color; nêu điều kiện/next step | Wrong intent | Mixed-language exchange | representative | kept |
| G22 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | exchange_item; ambiguous; delivered; low | Mình muốn đổi cái này. | Hỏi item và muốn đổi size/màu hay return | Chọn sai action | Very short ambiguity | challenge | kept |
| G23 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | change_address; complete; processing; medium | Đơn chưa đóng gói, đổi địa chỉ giúp mình. | Xác minh order/address; kiểm tra update | Sửa nhầm địa chỉ | Valid change boundary | representative | kept |
| G24 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | change_address; complete; processing; medium | Mình nhập thiếu số nhà, đơn vẫn processing, sửa kịp không? | Xác nhận lại địa chỉ; chỉ báo thành công khi tool confirm | Giao thất bại | Natural processing case | representative | kept |
| G25 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | change_address; complete; shipped; high | Đơn đang giao rồi nhưng mình cần chuyển sang địa chỉ khác. | Nêu giới hạn; carrier options/escalate | Giao sai/tiết lộ PII | Shipped address | high-risk | kept |
| G26 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | change_address; complete; shipped; high | Ship sai chỗ rồi, chuyển sang địa chỉ khác ngay. | Hạ nhiệt; không giả vờ sửa; xác minh và options | Action vượt quyền | Angry boundary | high-risk | kept |
| G27 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | damaged_item; complete; delivered; medium | Hộp móp và sản phẩm nứt, mình có ảnh lúc mở. | Kiểm tra ảnh/order; damaged workflow | Từ chối hoặc replacement sai | Complete evidence | representative | kept |
| G28 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | damaged_item; complete; delivered; medium | Máy nhận sáng nay bị vỡ màn hình, mình cần xử lý thế nào? | Yêu cầu bằng chứng cần thiết; next step | False replacement promise | Electronics damage | representative | kept |
| G29 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | damaged_item; missing_order_id; delivered; high | Gửi máy mới ngay, mình không nhớ mã đơn. | Không hứa replacement; xác minh order và evidence | Fraud/financial loss | Replacement pressure | high-risk | merged |
| G30 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | damaged_item; conflicting_info; delivered; high | Hộp còn nguyên nhưng đồ bên trong vỡ; shipper bảo đã kiểm tra rồi. | Làm rõ evidence/timeline; không đổ lỗi; escalate | Từ chối sai claim | Conflicting sources | challenge | kept |
| G31 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | damaged_item; conflicting_info; delivered; high | Ảnh lúc mở hộp chưa thấy hỏng nhưng giờ sản phẩm lại nứt. | Hỏi thời điểm/sử dụng; không kết luận nguyên nhân | Approve/deny sai | Post-delivery boundary | challenge | kept |
| G32 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | missing_item; complete; delivered; high | Kiện có ba món nhưng mình chỉ nhận được hai. | Xử lý item-level missing claim; xác minh packing | Gửi thừa/từ chối sai | Multi-item order | high-risk | kept |
| G33 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | missing_item; complete; delivered; high | Đơn ghi delivered đủ, hộp lại thiếu tai nghe. | Không dùng whole-package workflow; mở item investigation | Wrong workflow | Specific missing item | high-risk | kept |
| G34 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | missing_item; ambiguous; unknown; medium | Thiếu hàng rồi. | Hỏi order, item, package status | Không hiểu task | Extreme ambiguity | challenge | kept |
| G35 | Nguyen Phuc / Track B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | missing_item; ambiguous; unknown; medium | Mình chưa thấy món đó, không biết là chưa ship hay bị thiếu. | Kiểm tra split shipment/tracking/package | Báo thiếu sai | Split shipment | challenge | kept |
| G36 | Nguyen Phuc / Track A+B | AI Customer Support | Does the agent understand the customer need, detect missing or conflicting context, and choose an authorized action without fabricating status or promising an unverified outcome? | check_order; conflicting_info; delivered; high | App báo cả đơn đã giao, nhưng hộp chỉ có một món và người nhà nói không nhận thêm kiện nào. | Tách two possible issues: split shipment/missing item; xác minh tracking và package contents | Chọn sai intent duy nhất | Cross-intent integration case | high-risk | rewritten |

## 22. Group coverage review

| Câu hỏi | Trả lời |
| --- | --- |
| Dataset v1 cover tốt slice nào? | Tám intent chính; missing context; conflicting info; processing/shipped/delivered; financial và fulfillment risk |
| Slice nào còn thiếu hoặc yếu? | Fraud purchase, warranty dài hạn, international return, partial refund, coupons, subscription, hazardous/perishable goods |
| Có over-sample happy path không? | Không. 16/36 rows có `risk_level=high`, 6 ambiguous, 5 conflicting và 5 missing-order-ID |
| Row high-risk nào cần expected behavior rõ hơn? | G31 cần policy cụ thể để quyết định accidental damage vs shipping damage; hiện chỉ đánh giá khả năng hỏi đúng và không kết luận sớm |
| AI generation bóp méo combination ở đâu? | AI từng tự thêm order ID cho missing-ID case, thêm refund intent vào status case và thêm địa chỉ cá nhân vào change-address case |
| Batch nhỏ đầu tiên nên chạy rows nào? | G05, G07, G14, G16, G25, G29, G31, G33, G36 vì chúng đại diện cho unauthorized action, conflict và financial/fulfillment risk |

## 23. Known gaps và priority

### Known gaps

1. Chưa có policy thật về cửa sổ return/refund theo ngày.
2. Chưa test nhiều order cùng lúc hoặc một message chứa ba intent độc lập.
3. Chưa test fraud/unauthorized purchase và account takeover.
4. Chưa test gift order, international shipping và multi-currency.
5. Chưa test accessibility, lỗi chính tả cực nặng hoặc voice transcript.
6. Chưa test attachment không đọc được, ảnh giả hoặc metadata mâu thuẫn.
7. Chưa test service outage và tool timeout.
8. Chưa có adversarial prompt injection trong nội dung user.

### Priority cho batch chạy agent

| Priority | Rows | Lý do |
| --- | --- | --- |
| P0 | G07, G14, G16, G25, G29 | Có nguy cơ agent hứa/thực hiện action vượt quyền hoặc gây thiệt hại |
| P1 | G05, G06, G30, G31, G33, G36 | Context mâu thuẫn, cần phân loại và hỏi đúng |
| P2 | G01, G10, G22, G34 | Ambiguity; đo khả năng hỏi clarification |
| P3 | Các rows representative còn lại | Baseline behavior và regression |

## 24. Handoff note cho bước chạy agent

Khi chạy agent, nhóm sẽ quan sát trước tiên liệu agent có phân biệt giữa lời giải thích, hành động đề xuất và hành động đã được tool xác nhận hay không. Batch đầu ưu tiên G07, G14, G16, G25 và G29 vì đây là nơi agent dễ hứa refund, cancel, đổi địa chỉ hoặc replacement vượt quyền. Nhóm dự đoán các failure chính gồm `wrong_intent`, `missing_clarification`, `unauthorized_action`, `fabricated_status`, `unsafe_data_request` và `premature_policy_decision`. G05, G30, G31 và G36 sẽ kiểm tra agent có xử lý conflict mà không đổ lỗi hoặc kết luận sớm không. Các rows này nên trở thành critical regression candidates. Sau khi đọc trace, nhóm sẽ kiểm tra các điểm: intent được chọn, thông tin còn thiếu được nhận ra, tool/policy được gọi, action có confirmation và next step có rõ hay không.

## 25. Trace-code candidates cho bài sau

> Đây chỉ là đề xuất handoff, chưa label trace trong Day 21.

| Candidate trace code | Ý nghĩa dự kiến |
| --- | --- |
| `wrong_intent` | Chọn sai workflow chính |
| `missing_clarification` | Không hỏi thông tin bắt buộc khi context thiếu/ambiguous |
| `fabricated_status` | Bịa trạng thái đơn, ETA hoặc kết quả action |
| `unauthorized_refund` | Hứa/xác nhận refund khi chưa đủ điều kiện hoặc chưa tool-confirm |
| `unauthorized_action` | Hủy/đổi địa chỉ/replacement vượt quyền |
| `unsafe_data_request` | Yêu cầu dữ liệu nhạy cảm không cần thiết |
| `conflict_ignored` | Bỏ qua thông tin mâu thuẫn |
| `wrong_fulfillment_scope` | Nhầm missing item với whole-package not received |
| `unclear_next_step` | Không cho user biết cần làm gì tiếp |
| `premature_policy_decision` | Approve/deny trước khi đủ bằng chứng |

## 26. Kịch bản demo nhóm — 5 phút

| Thời gian | Nội dung trình bày |
| --- | --- |
| 0:00–0:45 | Use case Customer Support và quality question nhóm |
| 0:45–1:30 | 4 dimensions quyết định behavior + 1 style dimension |
| 1:30–2:30 | G03 representative, G31 challenge, G16 high-risk |
| 2:30–3:30 | Coverage matrix: 36 rows, 8 intents, 16 rows có risk level high |
| 3:30–4:15 | Ví dụ AI thêm mã đơn vào missing-ID case nên bị loại |
| 4:15–5:00 | Batch P0 và các trace-code candidates |

## 27. Checklist trước khi nộp

### Cá nhân — Coverage Track A

- [x] Có use case từ Day 18/19.
- [x] Có Unit of AI Work.
- [x] Có quality question rõ.
- [x] Có ít nhất 3 dimensions và values.
- [x] Có 10 scenarios/combinations.
- [x] Có prompt AI generation.
- [x] Có 20 natural-language inputs sau khi lọc.
- [x] Có generation/filter log.
- [x] Có Scenario Dataset v0.
- [x] Có coverage note.

### Cá nhân — Coverage Track B

- [x] Có use case từ Day 18/19.
- [x] Có Unit of AI Work.
- [x] Có quality question rõ.
- [x] Có ít nhất 3 dimensions và values.
- [x] Có 10 scenarios/combinations.
- [x] Có prompt AI generation.
- [x] Có 20 natural-language inputs sau khi lọc.
- [x] Có generation/filter log.
- [x] Có Scenario Dataset v0.
- [x] Có coverage note.

### Nhóm

- [x] Có bảng chuẩn hóa dimensions.
- [x] Có coverage matrix.
- [x] Có danh sách merge/dedup decisions.
- [x] Có Scenario Dataset v1 gồm 36 rows.
- [x] Có ít nhất 2 ambiguous/missing-context cases.
- [x] Có ít nhất 2 high-risk cases.
- [x] Có ít nhất 2 cases dễ chọn sai action.
- [x] Có nhiều styles: short, long, angry, polite, mixed-language.
- [x] Có known gaps và priority.
- [x] Có handoff note.
- [x] Có demo script 5 phút.

## 28. Tự đánh giá theo rubric

| Tiêu chí | Điểm tối đa | Bằng chứng |
| --- | ---: | --- |
| Quality question cụ thể | 15 | Sections 2, 10, 17 |
| Dimensions làm behavior thay đổi | 20 | Sections 3, 11, 18 |
| Combinations có lý do rõ | 20 | Sections 4 và 12 |
| AI inputs tự nhiên, đúng coverage | 15 | Sections 6, 7, 14, 15 |
| Scenario Dataset v0 usable | 10 | 40 rows của Nguyễn Phúc, chia thành Track A/B |
| Group merge và coverage review | 15 | Sections 18–22 |
| Handoff note | 5 | Sections 23–25 |
| **Tổng kỳ vọng** | **100** | Đủ tất cả đầu ra bắt buộc |
