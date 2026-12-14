import { ChapterId } from '../types';

export interface OralQAItem {
  id: string;
  number: number;
  subject: 'GDTMQT';
  category: 'Câu hỏi vấn đáp';
  section: string;
  question: string;
  answer: string;
  reference?: string;
}

export const GDTMQT_ORAL_SECTIONS = [
  'Tất cả nội dung',
  'Chương 1 · Giao dịch trực tiếp & CISG',
  'Chương 1 · Trung gian thương mại',
  'Chương 1 · Phương thức giao dịch đặc biệt',
  'Chương 2 · Incoterms 2020',
  'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
] as const;

export function getOralQAChapterId(item: OralQAItem): ChapterId {
  if (item.section.startsWith('Chương 2')) return 'ch2';
  if (item.section.startsWith('Chương 3')) return 'ch3';
  if (item.section.startsWith('Chương 4')) return 'ch4';
  return 'ch1';
}

export const GDTMQT_ORAL_QA: OralQAItem[] = [
  {
    id: 'gdtmqt-vd-01',
    number: 1,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Phân biệt BLDS và luật CISG về việc hủy chào hàng có khác nhau hay không? Và khác nhau ở điểm nào?',
    answer:
      '- Về bản chất thì giống nhau nhưng ở BLDS phải nêu rõ quyền này trong đề nghị.\n' +
      '- Cả 2 trường hợp nếu ghi là lời chào không được hủy → không được hủy ở cả 2 bộ luật.\n' +
      '- Bên CISG có thêm trường hợp không được hủy là dựa vào sự tin tưởng hợp lý của bên được chào hàng.\n' +
      '- CISG linh hoạt hơn về việc quy định hủy hay không hủy trong hợp đồng.',
    reference: 'Điều 16 CISG 1980 · Điều 390 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-02',
    number: 2,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Im lặng có phải là sự đồng ý (chấp nhận chào hàng) theo CISG 1980 và BLDS 2015 không?',
    answer:
      '- Theo Điều 18.1 CISG: Một lời tuyên bố hay một hành vi khác của người được chào hàng biểu lộ sự đồng ý với chào hàng cấu thành chấp nhận chào hàng. Sự im lặng hoặc bất hợp tác không mặc nhiên có giá trị một sự chấp nhận.\n' +
      '  + Ngoại lệ (Điều 18.3 CISG): Nếu theo tập quán (practices) đã xác lập giữa các bên hoặc thói quen thương mại (usages), người được chào hàng có thể thể hiện sự chấp nhận bằng cách thực hiện một hành vi cụ thể (như gửi hàng đi hoặc trả tiền hàng) mà không cần gửi thông báo bằng lời nói/văn bản. Lưu ý: ở đây hành vi thực tế là chấp nhận, chứ không phải bản thân sự im lặng đơn thuần.\n' +
      '- Theo Điều 393.2 BLDS 2015: Sự im lặng của bên được đề nghị không được coi là chấp nhận đề nghị giao kết hợp đồng, trừ trường hợp có thỏa thuận trước hoặc theo thói quen đã được xác lập giữa các bên.\n' +
      '  + Ví dụ thỏa thuận trước: trong hợp đồng nguyên tắc hoặc thư chào hàng trước đó hai bên đã thống nhất "Nếu trong vòng 5 ngày bên mua không phản hồi thì xem như đồng ý".\n' +
      '  + Ví dụ thói quen đã xác lập: trong các giao dịch trước đây, bên bán gửi hàng khi bên mua im lặng và bên mua vẫn tiếp nhận, thanh toán bình thường mà không phản đối.',
    reference: 'Điều 18.1 & 18.3 CISG 1980 · Điều 393.2 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-03',
    number: 3,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question:
      'Tình huống 2: Tranh chấp giữa Nguyên đơn (công ty Argentina) và Bị đơn (công ty Italia) tại Tòa án Argentina. Người mua Argentina đàm phán mua máy móc công nghiệp theo mẫu đơn chào hàng chuẩn của người bán Italia. Người mua không có ý kiến gì ngoài việc yêu cầu thay đổi kích cỡ một số phụ tùng kèm theo, sau đó ký vào đơn chào hàng và gửi đến ngân hàng xin cấp tín dụng. Sau đó người mua kiện cho rằng hợp đồng chưa được thành lập và viện dẫn Điều 18 CISG (im lặng không phải chấp nhận). Theo anh chị, tình huống trên đã hình thành hợp đồng chưa?',
    answer:
      'Đã hình thành hợp đồng:\n' +
      '- Trước hết xác định luật điều chỉnh: Argentina và Italia đều là thành viên của CISG → có thể dùng các điều khoản của CISG để xử lý tranh chấp (lưu ý xem các bên có loại trừ CISG hay quốc gia có bảo lưu điều khoản nào không).\n' +
      '- Chào hàng sử dụng mẫu đơn chào hàng chuẩn (gồm ít nhất các thông tin trọng yếu như tên hàng hóa chính, số lượng, đơn giá).\n' +
      '- Phía được chào hàng đồng ý nhưng yêu cầu thay đổi một số phụ tùng kèm theo → không phải thay đổi trọng yếu (tên hàng, giá, ...). Không cần phải chấp nhận vô điều kiện khi không ảnh hưởng đến điều khoản chính của hợp đồng.\n' +
      '- Bên được chào còn đã ký vào đơn chào hàng và đem đơn chào hàng đó đến ngân hàng để xin cấp tín dụng cho thương vụ → theo Điều 18.1 CISG đã hình thành hợp đồng vì có các hành vi thể hiện sự đồng ý của bên được chào hàng cấu thành chấp nhận chào hàng.',
    reference: 'Điều 18.1 & Điều 19 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-04',
    number: 4,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question:
      'Bài 1: Công ty Y (Ba Lan) gửi cho công ty X (Việt Nam) chào hàng có giá trị hiệu lực đến ngày 30/5.\n' +
      '- 26/5: X gửi chấp nhận chào hàng, trong đó chấp nhận các điều khoản khác trừ một điều khoản về việc trả tiền bằng USD và đề nghị giảm giá.\n' +
      '- 27/5: Y đã bán lô hàng cho người mua khác.\n' +
      '- 29/5: X chấp nhận toàn bộ chào hàng ban đầu và khiếu nại đòi bồi thường.\n' +
      'Ai đúng? Ai sai?',
    answer:
      '⇒ X sai, Y đúng.\n' +
      '- Ba Lan và Việt Nam đều là thành viên của Công ước Viên nên việc dùng CISG là hợp lý (trong đề bài không quy định dùng luật của quốc gia nào).\n' +
      '- Ngày 26/5 khi X chấp nhận chào hàng trong đó thay đổi điều khoản về việc trả tiền bằng USD và đề nghị giảm giá → thay đổi các điều khoản cơ bản ⇒ Chào hàng ban đầu đã hết hiệu lực → Chuyển sang bước hoàn giá (Counter-offer).\n' +
      '- Ngày 29/5 X đưa ra lời chấp nhận thì không còn giá trị cho đề nghị giao kết hợp đồng cũ đã bị hủy bỏ, dù vẫn còn trong thời hạn hiệu lực ban đầu đến ngày 30/5.',
    reference: 'Điều 19 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-05',
    number: 5,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question:
      'Bài 2: Ngày 22/4/2007 công ty Petrolex (VN) gửi cho công ty IPI (Pháp) chào hàng cố định bán dầu thô với đủ 6 điều khoản chủ yếu, giao hàng tháng 6, 7, 8/2007, hiệu lực đến 17/5/2007 (rơi vào Chủ nhật). 16h30 ngày 16/5 Petrolex thảo sẵn điện tín báo hết hạn nhưng đến 18/5 mới gửi. 23h18 ngày 16/5, IPI gửi bức điện: "Chúng tôi chấp nhận đề nghị ngày 22/4/2007 của Quý Công ty về việc giao hàng vào tháng 6,7,8/2007 và chúng tôi sẽ quay trở lại vấn đề này với chương trình bốc rót cụ thể". IPI mở L/C nhưng Petrolex không giao hàng; IPI đòi hủy HĐ và bồi thường 47.600 USD. Giữa hai bên đã có HĐ chưa?',
    answer:
      '⇒ Giữa hai bên chưa có hợp đồng.\n' +
      '- Chấp nhận diễn ra trong thời hạn hiệu lực: Đúng (theo Điều 20.2 CISG, khi ngày cuối rơi vào ngày nghỉ thì thời hạn hiệu lực được kéo dài đến ngày làm việc tiếp theo).\n' +
      '- Lưu ý về nguồn luật điều chỉnh: Pháp là thành viên của CISG nhưng vào năm 2007 thì Việt Nam chưa trở thành thành viên của CISG (đến năm 2015 Việt Nam mới gia nhập CISG) → Không thể nghiễm nhiên sử dụng CISG (chỉ dùng khi các bên hoặc cơ quan trọng tài đồng ý).\n' +
      '- Tuy nhiên, dù theo CISG hay BLDS thì nội dung "chúng tôi sẽ quay trở lại vấn đề này với chương trình bốc rót cụ thể" đối với sản phẩm xăng dầu liên quan trực tiếp đến địa điểm giao hàng, nhận hàng, hệ thống nhận xăng dầu → ảnh hưởng đến địa điểm giao hàng và khối lượng hàng thực tế giao.\n' +
      '- Chào hàng ban đầu đề cập đủ 6 điều khoản chủ yếu (giá cả, thanh toán, chất lượng và số lượng hàng hóa, thời gian và địa điểm giao hàng, phạm vi trách nhiệm của một bên đối với bên kia và giải quyết tranh chấp), trong khi bức điện của IPI chỉ xác nhận 2 vấn đề và để mở chương trình bốc rót → Hình thành một hoàn giá (counter-offer) → Chào hàng ban đầu hết hiệu lực → Chưa hình thành hợp đồng.',
    reference: 'Điều 19 & Điều 20.2 CISG 1980 · BLDS Việt Nam',
  },
  {
    id: 'gdtmqt-vd-06',
    number: 6,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question:
      'Review 1 (Dò bài buổi 3): DN A thực hiện quảng cáo trên báo có nội dung: "Khách hàng mua sản phẩm của DN trong dịp lễ 2/9 (hoặc dịp 30/4) và may mắn trúng thưởng thông qua hình thức bốc thăm thì sẽ nhận được quà tặng trị giá 1 triệu / 2 triệu đồng". Đây là chào hàng tự do hay chào hàng cố định?',
    answer:
      '→ Chào hàng cố định.\n' +
      '- Vì doanh nghiệp đưa ra cam kết cụ thể trong khoảng thời gian nhất định → có tính ràng buộc rõ ràng với người chào hàng (khách hàng mua hàng trong thời gian này, khi bốc thăm trúng thưởng thì hiển nhiên được nhận quà tặng).\n' +
      '- Lưu ý sự khác biệt giữa Công ước Viên và Luật Việt Nam về đối tượng nhận chào hàng:\n' +
      '  + Công ước Viên (Điều 14 CISG): Chào hàng phải gửi tới một hoặc một vài người xác định và ấn định 3 điều kiện về hàng hóa, số lượng, giá cả.\n' +
      '  + Luật Việt Nam (Điều 386.1 BLDS 2015): Cho phép đề nghị giao kết hợp đồng gửi tới công chúng, không ràng buộc cứng về 3 nội dung tối thiểu như CISG.',
    reference: 'Điều 14 CISG 1980 · Điều 386.1 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-07',
    number: 7,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Review 2: Phân biệt chào hàng tự do và chào hàng cố định.',
    answer:
      '- Chào hàng tự do:\n' +
      '  + Là một lời chào hàng không ràng buộc về trách nhiệm cung cấp hàng hóa một cách chắc chắn đối với người chào hàng.\n' +
      '  + Nếu người được chào có chấp nhận thì hợp đồng giao kết của 2 bên vẫn chưa hình thành.\n' +
      '- Chào hàng cố định:\n' +
      '  + Thể hiện ý chí muốn bán hàng thực sự của người bán; ràng buộc người chào hàng trong thời hạn hiệu lực của lời chào.\n' +
      '  + Nếu người được chào chấp nhận vô điều kiện trong thời hạn hiệu lực đó thì hợp đồng được hình thành.',
    reference: 'Chương 1 · Giao dịch trực tiếp',
  },
  {
    id: 'gdtmqt-vd-08',
    number: 8,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Review 3: Điều kiện hiệu lực của chào hàng là gì?',
    answer:
      '- ĐK1: Thỏa mãn các điều kiện nội dung của một chào hàng (rõ ràng, thể hiện ý chí ràng buộc).\n' +
      '- ĐK2: Chào hàng đến tay người được chào trong thời hạn hiệu lực của chào hàng.\n' +
      '- ĐK3: Người chào hàng không rút lại (withdraw) hoặc hủy (revoke) chào hàng hợp lệ.',
    reference: 'Điều 14–16 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-09',
    number: 9,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Review 4.1 (Đúng hay Sai? Giải thích): "Chào hàng có thể bị rút lại miễn là người được chào chưa gửi thông báo chấp nhận chào hàng."',
    answer:
      '→ Sai.\n' +
      '- Chào hàng chỉ có thể bị rút lại (withdraw) khi thông báo rút lại chào hàng đến trước hoặc cùng thời điểm với lời chào hàng đến tay người được chào hàng (Điều 15.2 CISG), không phải tính theo mốc "chưa gửi thông báo chấp nhận".\n' +
      '- Do đó, nếu gửi email hoặc gọi điện thoại để chào hàng thì gần như không rút lại được.',
    reference: 'Điều 15.2 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-10',
    number: 10,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Review 4.2 (Dò bài buổi 3 — Đúng hay Sai?): "Chào hàng có thể bị hủy miễn là người được chào chưa gửi thông báo chấp nhận chào hàng."',
    answer:
      '→ Sai (không nghiễm nhiên) kể cả theo Công ước Viên và BLDS 2015.\n' +
      '- Theo BLDS 2015 (Điều 390): Bên đề nghị giao kết hợp đồng phải nêu rõ quyền hủy bỏ trong đề nghị; nếu không quy định thì các đề nghị đều không thể tự ý hủy bỏ.\n' +
      '- Theo CISG (Điều 16.1 & 16.2): Dù bên được chào hàng chưa gửi thông báo chấp nhận, chào hàng vẫn KHÔNG thể bị hủy bỏ trong 2 trường hợp ngoại lệ:\n' +
      '  (a) Chào hàng quy định (bằng cách đưa ra thời hạn để chấp nhận hoặc bằng cách khác) rằng nó không thể bị hủy bỏ; hoặc\n' +
      '  (b) Bên được chào hàng đã hành động dựa trên sự tin tưởng hợp lý rằng chào hàng đó không thể bị hủy bỏ.',
    reference: 'Điều 16.1–16.2 CISG 1980 · Điều 390 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-11',
    number: 11,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question: 'Review 4.3 (Dò bài buổi 3 — Đúng hay Sai?): "Theo CISG, thời điểm chào hàng có hiệu lực là do các bên quy định trong hợp đồng."',
    answer:
      '→ Sai.\n' +
      '- Theo Điều 15.1 CISG: "Một chào hàng có hiệu lực khi nó tới nơi người được chào hàng" (không phải do các bên quy định trong hợp đồng — lúc chào hàng thì hợp đồng còn chưa hình thành).\n' +
      '- Theo Điều 15.2 CISG, chào hàng dù là chào hàng cố định vẫn có thể bị rút lại nếu thông báo rút lại đến trước hoặc cùng lúc với chào hàng.\n' +
      '- Ngoài ra, theo Điều 20.2 CISG, thời hạn hiệu lực cũng có thể bị ảnh hưởng nếu ngày cuối rơi vào ngày lễ hoặc ngày nghỉ chính thức.',
    reference: 'Điều 15.1–15.2 & Điều 20.2 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-12',
    number: 12,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Giao dịch trực tiếp & CISG',
    question:
      'Review 4.4 (Câu hỏi thêm trong note): A gửi B một chào hàng. B chấp nhận chào hàng và bổ sung rằng hợp đồng cần phải thể hiện song ngữ Anh và Việt thay vì chỉ sử dụng ngôn ngữ Anh. Chấp nhận này đã cấu thành nên hợp đồng giữa A và B chưa?',
    answer:
      '→ Sai (chưa hình thành hợp đồng).\n' +
      '- Phân tích: Việc bổ sung "thể hiện song ngữ Anh và Việt thay vì chỉ sử dụng ngôn ngữ Anh" không đảm bảo 100% bản dịch từ tiếng Anh sang tiếng Việt hoàn toàn chính xác và đồng nhất về nghĩa pháp lý (ví dụ: tiếng Anh dùng dấu phẩy phân cách hàng nghìn, tiếng Việt dùng dấu chấm) → Không ai bảo đảm được có làm thay đổi các điều kiện cơ bản của chào hàng hay không.\n' +
      '- Theo BLDS 2015 (Điều 392) thì hiển nhiên là sai, vì sửa đổi, bổ sung bất kỳ nội dung nào của đề nghị đều cấu thành đề nghị mới.',
    reference: 'Điều 19 CISG 1980 · Điều 392 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-13',
    number: 13,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question: 'Bên môi giới được hưởng thù lao môi giới (brokerage) khi nào? Môi giới nhà đất mà khách mua bùng cọc thì có được hưởng thù lao không?',
    answer:
      '- Theo Điều 153 Luật Thương mại 2005: Trừ trường hợp có thỏa thuận khác, quyền hưởng thù lao môi giới phát sinh từ thời điểm các bên được môi giới đã ký hợp đồng với nhau.\n' +
      '- Trường hợp môi giới nhà đất mà khách mua bùng cọc (chưa ký hợp đồng mua bán chính thức): Không được hưởng thù lao môi giới, vì chưa hoàn thành nghĩa vụ môi giới (các bên chưa ký hợp đồng với nhau, trừ khi hợp đồng môi giới có thỏa thuận khác).',
    reference: 'Điều 153 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-14',
    number: 14,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question: 'Những điều khoản nào nên có trong Hợp đồng môi giới (HĐMG)?',
    answer:
      'Luật Thương mại không quy định bắt buộc về hình thức và nội dung cố định (trừ lĩnh vực pháp luật chuyên ngành có quy định riêng), nhưng một HĐMG nên có các điều khoản:\n' +
      '- Đối tượng của dịch vụ môi giới\n' +
      '- Thù lao môi giới\n' +
      '- Phương thức và thời hạn thanh toán\n' +
      '- Thời hạn hiệu lực hợp đồng\n' +
      '- Quyền và nghĩa vụ của các bên\n' +
      '- Giải quyết tranh chấp (cơ quan, địa điểm giải quyết tranh chấp).',
    reference: 'Điều 150–154 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-15',
    number: 15,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question:
      'Thảo luận (HĐ môi giới): Công ty A (Nhật Bản) ký HĐ môi giới với Công ty B (VN) để bán thiết bị lạnh công nghiệp cho Công ty C (VN). HĐ quy định: "Mức thù lao: 1,2% giá trị HĐ mà A ký được với C" và "Thời hạn thanh toán: Trong vòng 10 ngày kể từ ngày nhận được tiền thanh toán của Công ty C". A đã ký được HĐ với C nhưng C gặp khó khăn tài chính nên chưa thanh toán cho A. B kiện đòi A trả thù lao vì đã hoàn thành nghĩa vụ. Hướng xử lý theo pháp luật Việt Nam?',
    answer:
      '⇒ Công ty B kiện đòi A thanh toán là SAI.\n' +
      '- Theo Điều 153 Luật Thương mại 2005: "Trừ trường hợp có thỏa thuận khác", quyền hưởng thù lao môi giới phát sinh từ thời điểm các bên được môi giới đã ký hợp đồng với nhau.\n' +
      '- Tuy nhiên, giữa A và B đã có thỏa thuận khác rất rõ ràng trong hợp đồng: "Thời hạn thanh toán: Trong vòng 10 ngày kể từ ngày nhận được tiền thanh toán của Công ty C".\n' +
      '- Vì C chưa thanh toán cho A nên nghĩa vụ thanh toán thù lao của A cho B chưa đến hạn → B kiện bắt A thanh toán là không có cơ sở.\n' +
      '- Bài học thực tiễn: B đã bất cẩn khi ký điều khoản thanh toán ràng buộc vào việc C trả tiền, tự làm khó mình và mất lợi thế mà Điều 153 LTM vốn bảo vệ.',
    reference: 'Điều 153 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-16',
    number: 16,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question: 'Bên giao đại lý là chủ sở hữu đối với hàng hóa hoặc tiền giao cho bên đại lý (Điều 170 LTM 2005) — Điều này tạo ra rủi ro gì cho bên giao đại lý?',
    answer:
      '- Do bên giao đại lý vẫn là chủ sở hữu nhưng lại phải giao hàng hóa/tiền cho bên đại lý chiếm hữu để bán/mua giúp → phát sinh rủi ro trong việc kiểm soát, bảo quản hàng hóa (hư hỏng, mất mát, thất thoát hàng).\n' +
      '- Ngoài ra còn rủi ro bên đại lý chiếm dụng tiền hàng, bán sai giá ấn định hoặc bán phá giá gây ảnh hưởng đến uy tín và quyền lợi của bên giao đại lý.',
    reference: 'Điều 170 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-17',
    number: 17,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question: 'So sánh điểm giống và khác nhau giữa Môi giới thương mại và Đại lý thương mại? (Nằm trong phần thi vấn đáp)',
    answer:
      '1. Giống nhau:\n' +
      '- Đều là hoạt động trung gian thương mại theo Luật Thương mại 2005, bên trung gian đều là thương nhân và hưởng thù lao.\n\n' +
      '2. Khác nhau:\n' +
      '- Hình thức HĐ:\n' +
      '  + Môi giới: Không quy định bắt buộc (trừ ngành nghề chuyên biệt có luật riêng).\n' +
      '  + Đại lý: Bắt buộc phải bằng văn bản hoặc hình thức khác có giá trị pháp lý tương đương (Đ168 LTM).\n' +
      '- Quyền chiếm hữu hàng hóa, dịch vụ:\n' +
      '  + Môi giới: Không có quyền chiếm hữu, không có quyền sở hữu hàng hóa.\n' +
      '  + Đại lý: Có quyền chiếm hữu, không có quyền sở hữu hàng hóa.\n' +
      '- Thời hạn:\n' +
      '  + Môi giới: Ủy thác từng lần.\n' +
      '  + Đại lý: Quan hệ hợp đồng dài hạn (ủy thác có thời hạn, thường lâu dài).\n' +
      '- Tư cách nhân danh:\n' +
      '  + Môi giới: Không nhân danh bên nào cả, không đứng tên trên HĐ giữa các bên.\n' +
      '  + Đại lý: Nhân danh chính mình để mua bán hàng hóa với khách hàng.\n' +
      '- Thực hiện hợp đồng:\n' +
      '  + Môi giới: Không tham gia thực hiện HĐ và không chịu trách nhiệm về việc thực hiện HĐ giữa các bên được môi giới.\n' +
      '  + Đại lý: Trực tiếp ký kết, thực hiện HĐ với khách hàng và chịu trách nhiệm chấp hành HĐ.\n' +
      '- Thù lao:\n' +
      '  + Môi giới: Theo thỏa thuận trong HĐ, thường phát sinh khi các bên ký kết HĐ với nhau.\n' +
      '  + Đại lý: Đa dạng tùy loại hình đại lý (hoa hồng theo tỷ lệ % hoặc chênh lệch giá bán).',
    reference: 'Điều 150–154 & Điều 166–177 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-18',
    number: 18,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question:
      'Bài tập 1 (Hợp đồng đại lý): Công ty TNHH thực phẩm nước giải khát A (100% vốn Hàn Quốc tại VN) ký HĐ đại lý số 05/2010 với chị Trần Thị T (hộ kinh doanh) để bán sản phẩm tại thị xã Hà G với mức tiêu thụ bắt buộc: nước tinh lọc 3.000 thùng/tháng (01/02–30/04/2010), sau đó 2.400 thùng/tháng; sữa chua Yoyo 300 thùng/tháng; nước tăng lực Buffalo 500 thùng/tháng. Giá theo báo giá hàng tháng có chiết khấu cho đại lý. Đây là loại hợp đồng đại lý gì?',
    answer:
      '⇒ Chiếu theo các quy định về hợp đồng đại lý (Điều 169 Luật Thương mại 2005), đây là ĐẠI LÝ BAO TIÊU.\n' +
      '- Lý do: Bên đại lý (chị T) thực hiện việc mua, bán trọn vẹn một khối lượng hàng hóa nhất định theo định mức cam kết hàng tháng với bên giao đại lý (Công ty A).',
    reference: 'Điều 169 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-19',
    number: 19,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Trung gian thương mại',
    question:
      'Bài tập 2 (Honda Việt Nam và các HEAD): HVN không bán sản phẩm trực tiếp đến người tiêu dùng mà thông qua các HEAD. Các HEAD không nhận hàng ký gửi mà phải trả tiền khi mua hàng từ HVN; sản phẩm thuộc hoàn toàn quyền sở hữu của HEAD và HVN không thể ép HEAD bán giá bao nhiêu. Quan hệ giữa HVN và HEAD có phải là quan hệ đại lý không?',
    answer:
      '⇒ KHÔNG phải là quan hệ đại lý thương mại.\n' +
      '- Bản chất đại lý thương mại: Đại lý chỉ có quyền CHIẾM HỮU hàng hóa, KHÔNG có quyền SỞ HỮU (hàng hóa vẫn thuộc sở hữu của bên giao đại lý — Điều 170 LTM).\n' +
      '- Trong trường hợp này, các HEAD đã mua đứt hàng từ HVN và được chuyển giao hoàn toàn quyền sở hữu, tự quyết định giá bán như đối tác kinh doanh độc lập.\n' +
      '- Do đó, chiếu theo pháp luật, các HEAD không phải là đại lý thương mại và không nằm trong 4 hình thức trung gian thương mại. Gọi đúng bản chất, HEAD là NHÀ PHÂN PHỐI (Distributor) sản phẩm cho Honda Việt Nam; nếu có tranh chấp sẽ căn cứ vào hợp đồng phân phối giữa HVN và HEAD để giải quyết.',
    reference: 'Điều 166 & Điều 170 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-20',
    number: 20,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question:
      'Nguyên nhân tồn tại và phát triển của mua bán đối lưu? Ưu, nhược điểm của mua bán đối lưu? Tại sao đôi khi giá trị hàng hóa giao đi không cân bằng với giá trị hàng hóa nhận về?',
    answer:
      '1. Nguyên nhân tồn tại và phát triển:\n' +
      '- Xuất khẩu nhằm thu về một lượng hàng hóa có giá trị tương đương chứ không phải để thu ngoại tệ như XK thông thường.\n' +
      '- Khắc phục sự thiếu hụt ngoại tệ để nhập khẩu các mặt hàng thiết yếu và nâng cao đời sống.\n' +
      '- Đáp ứng nhu cầu nhập khẩu nguyên vật liệu phục vụ các ngành công nghiệp trong nước.\n' +
      '- Giúp thương nhân hạn chế giao dịch ngoại hối khi chính phủ kiểm soát chặt chẽ (VD: VN những năm 70 bị cấm vận, hạn chế ngoại tệ).\n\n' +
      '2. Ưu điểm:\n' +
      '- Không bị ảnh hưởng bởi biến động tỷ giá (tiền chỉ là phương tiện đo lường giá trị).\n' +
      '- Giảm chi phí giao dịch thanh toán qua ngân hàng.\n\n' +
      '3. Nhược điểm:\n' +
      '- Đôi khi giá trị hàng hóa giao đi không cân bằng với hàng hóa nhận về. Tại sao? Vì hàng hóa khác nhau về mặt chủng loại, đơn vị tính nên khó chia nhỏ/chia lẻ để tính ngang bằng tuyệt đối (VD: 100 ô tô = 1.057 xe đạp = 7 máy bay), hoặc năng lực sản xuất không đáp ứng đúng bội số → chỉ cân bằng tương đối và phần chênh lệch có thể phải bù bằng tiền.\n' +
      '- Ràng buộc điều kiện mua lại, giảm quyền tự do lựa chọn so với nhận tiền mặt.\n' +
      '- Tính linh hoạt thấp, tính cố định cao: khó tìm được cặp thương nhân có nhu cầu khớp nhau về mặt hàng và thời điểm (VD: áo mùa đông vào thời điểm đối tác chưa cần).',
    reference: 'Chương 1 · Mục 4.1 Mua bán đối lưu (Counter trade)',
  },
  {
    id: 'gdtmqt-vd-21',
    number: 21,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Sự khác nhau giữa Hàng đổi hàng cổ điển (Pure Barter) và Hàng đổi hàng hiện đại (Barter-like) là gì?',
    answer:
      '- Cách thức trao đổi:\n' +
      '  + Cổ điển (Pure Barter): Trao đổi trực tiếp hiện vật lấy hiện vật (VD: bên A giao gỗ và nhận lại xe máy từ bên B), hai giao dịch diễn ra đồng thời.\n' +
      '  + Hiện đại (Barter-like): Trao đổi hàng hóa dựa trên cơ sở quy đổi ra giá trị tiền tệ, hoặc kết hợp giao hàng kèm thanh toán một phần tiền cho phần chênh lệch.\n' +
      '- Sự tham gia của tiền tệ:\n' +
      '  + Cổ điển: Không có sự tham gia hay quy đổi ra tiền tệ.\n' +
      '  + Hiện đại: Có sự tham gia của đồng tiền để định giá, cân đối giao dịch và thanh toán phần chênh lệch nhỏ.\n' +
      '- Đảm bảo sự cân bằng:\n' +
      '  + Cổ điển: Quan tâm trực tiếp đến giá trị sử dụng, giá trị giao đi = giá trị nhận về.\n' +
      '  + Hiện đại: Cân bằng về trị giá thông qua định giá (VD: 3 ô tô 100.000 USD đổi 100 MT cà phê 100.000 USD) hoặc dùng tiền bù chênh lệch (VD: 2 ô tô 90.000 USD + 10.000 USD đổi 100 MT cà phê 100.000 USD).',
    reference: 'Chương 1 · Mua bán đối lưu (Hàng đổi hàng)',
  },
  {
    id: 'gdtmqt-vd-22',
    number: 22,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Vai trò của đồng tiền trong hàng đổi hàng hiện đại là gì?',
    answer:
      '- Thực hiện chức năng tính toán (kế toán): Đồng tiền được dùng làm thước đo để định giá lượng hàng hóa giao đi và lượng hàng hóa nhận về (VD: quy đổi ra USD), giúp đảm bảo nguyên tắc cân bằng giá trị.\n' +
      '- Thanh toán phần giá trị chênh lệch: Khi trị giá hai lô hàng không tương đương hoàn toàn, đồng tiền dùng để chi trả phần chênh lệch nhỏ nhằm cân bằng giao dịch.\n' +
      '- Giảm thiểu nhu cầu sử dụng ngoại hối: Vì chỉ thanh toán phần chênh lệch thay vì toàn bộ hợp đồng, cơ chế này giúp khắc phục thiếu hụt ngoại tệ và hạn chế giao dịch ngoại hối khi chính phủ kiểm soát chặt.',
    reference: 'Chương 1 · Mua bán đối lưu (Barter-like)',
  },
  {
    id: 'gdtmqt-vd-23',
    number: 23,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'So sánh Giao dịch bồi hoàn (Offset) với Mua lại sản phẩm (Buyback)?',
    answer:
      '- Buyback (Mua lại sản phẩm): Mua lại chính sản phẩm hoàn chỉnh được sản xuất ra từ thiết bị, dây chuyền, công nghệ đã cung cấp.\n' +
      '- Offset (Giao dịch bồi hoàn): Thỏa thuận mua sản phẩm kèm điều kiện bên bán phải mua lại một tỷ lệ % bộ phận/linh kiện (components), nguyên liệu, bí quyết công nghệ hoặc thực hiện lắp ráp tại nước người mua (kèm các dịch vụ và ưu huệ về đầu tư, thuế quan). Ví dụ: VN mua máy bay của Mỹ với điều kiện một số linh kiện do VN cung cấp.',
    reference: 'Chương 1 · Mục 4.1 Mua bán đối lưu',
  },
  {
    id: 'gdtmqt-vd-24',
    number: 24,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Bù trừ (Compensation) với Giao dịch bồi hoàn (Offset) khác nhau như thế nào?',
    answer:
      '- Compensation (Bù trừ): Dựa thuần túy trên giá trị của hàng hóa/dịch vụ trao đổi (hai bên giao hàng, ghi nhận giá trị vào tài khoản ngân hàng và cuối kỳ đối chiếu bù trừ, thanh toán phần chênh lệch).\n' +
      '- Offset (Giao dịch bồi hoàn): Dựa trên giá trị hàng hóa/dịch vụ KẾT HỢP với một phần ưu đãi/ưu huệ (chẳng hạn ưu đãi thuế quan, ưu đãi đầu tư, chuyển giao linh kiện/lắp ráp nhằm tạo cân bằng thương mại giữa hai nước).',
    reference: 'Chương 1 · Mục 4.1 Mua bán đối lưu',
  },
  {
    id: 'gdtmqt-vd-25',
    number: 25,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'So sánh Mua bán đối lưu và Tạm nhập, tái xuất?',
    answer:
      '- Mục đích:\n' +
      '  + Mua bán đối lưu: Tiêu dùng sản phẩm; mục đích trao đổi hàng hóa, tập trung vào giá trị sử dụng.\n' +
      '  + Tạm nhập, tái xuất: Không tiêu dùng sản phẩm; mục đích sinh lời từ chênh lệch giá.\n' +
      '- Chủng loại hàng hóa:\n' +
      '  + Mua bán đối lưu: Nhiều loại hàng hóa khác nhau trao đổi qua lại.\n' +
      '  + Tạm nhập, tái xuất: Chỉ 1 loại hàng hóa (nhập nguyên trạng rồi xuất đi).\n' +
      '- Số bên tham gia:\n' +
      '  + Mua bán đối lưu: 2 bên.\n' +
      '  + Tạm nhập, tái xuất: 3 bên (giao dịch tam giác — bên B ở giữa mua của A rồi bán lại cho C; ngoại lệ bảo hành, triển lãm không nhằm chênh lệch giá nhưng vẫn tính là tạm nhập tái xuất).',
    reference: 'Chương 1 · Mục 4.1 & 4.2',
  },
  {
    id: 'gdtmqt-vd-26',
    number: 26,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Quá cảnh và Chuyển khẩu khác nhau như thế nào? So sánh Chuyển khẩu với Tạm nhập, tái xuất?',
    answer:
      '1. Quá cảnh (Điều 241 LTM 2005) vs. Chuyển khẩu (Điều 30 LTM 2005):\n' +
      '- Quá cảnh: Hàng hóa vẫn thuộc quyền sở hữu của thương nhân nước ngoài, họ chỉ "mượn đường" qua lãnh thổ VN; doanh nghiệp VN chỉ cung cấp dịch vụ logistics, lưu kho, lưu bãi, trung chuyển.\n' +
      '- Chuyển khẩu: Hàng hóa thuộc quyền sở hữu của thương nhân VN (mua hàng từ một nước/vùng lãnh thổ để bán sang một nước/vùng lãnh thổ ngoài lãnh thổ VN).\n\n' +
      '2. So sánh Chuyển khẩu với Tạm nhập, tái xuất:\n' +
      '- Giống nhau: Đều là hình thức mua bán hàng hóa quốc tế, mua đi bán lại qua trung gian.\n' +
      '- Khác nhau:\n' +
      '  + Chuyển khẩu: KHÔNG phải làm thủ tục hải quan nhập khẩu vào VN và xuất khẩu ra khỏi VN (có 3 dạng: đi thẳng từ nước XK → nước NK không qua cửa khẩu VN; có qua cửa khẩu VN nhưng không làm thủ tục XNK; hoặc qua cửa khẩu VN vào kho ngoại quan/khu trung chuyển không làm thủ tục XNK).\n' +
      '  + Tạm nhập, tái xuất: Phải làm đủ 2 lần thủ tục hải quan (làm thủ tục nhập khẩu vào VN khi tạm nhập, sau đó làm thủ tục xuất khẩu ra khỏi VN khi tái xuất).',
    reference: 'Điều 29, 30 & 241 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-27',
    number: 27,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Trong Gia công quốc tế, quyền sở hữu nguyên vật liệu thường thuộc về bên giao gia công — Nếu xảy ra rủi ro thì trách nhiệm thuộc về ai?',
    answer:
      '- Nếu là hình thức gia công "mua đứt bán đoạn": Bên nhận gia công nhập khẩu nguyên vật liệu và trả tiền mua luôn NVL đó, tiến hành sản xuất rồi xuất khẩu thành phẩm ⇒ Quyền sở hữu thuộc bên nhận gia công nên BÊN NHẬN GIA CÔNG phải chịu rủi ro nếu phát sinh.\n' +
      '- Đối với các hợp đồng gia công thông thường (không phải mua đứt bán đoạn): Quyền sở hữu nguyên vật liệu vẫn thuộc về bên giao gia công ⇒ BÊN GIAO GIA CÔNG chịu rủi ro đối với nguyên vật liệu (trừ trường hợp do lỗi của bên nhận gia công hoặc có thỏa thuận khác).',
    reference: 'Điều 178 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-28',
    number: 28,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Phân biệt Gia công quốc tế với Tạm nhập, tái xuất?',
    answer:
      '- Mục đích:\n' +
      '  + Gia công quốc tế: Nhận phí thù lao từ việc gia công (như xuất khẩu lao động tại chỗ).\n' +
      '  + Tạm nhập, tái xuất: Tìm kiếm lợi nhuận, sinh lời từ chênh lệch giá (nhập − xuất).\n' +
      '- Hàng hóa:\n' +
      '  + Gia công quốc tế: Gia tăng thêm phần chế biến, thêm công đoạn sản xuất rồi mới xuất thành phẩm đi.\n' +
      '  + Tạm nhập, tái xuất: Không gia tăng giá trị/chế biến; nhập nguyên trạng như thế nào thì xuất đi như thế ấy.\n' +
      '- Quyền sở hữu hàng hóa:\n' +
      '  + Gia công quốc tế: Thường vẫn thuộc sở hữu của bên đặt gia công ở nước ngoài (trừ trường hợp mua đứt bán đoạn).\n' +
      '  + Tạm nhập, tái xuất: Khi nước tái xuất nhập khẩu vào thì hàng hóa thuộc quyền sở hữu của nước tái xuất.\n' +
      '- Thành phần tham gia:\n' +
      '  + Gia công quốc tế: 2 bên (bên đặt gia công và bên nhận gia công).\n' +
      '  + Tạm nhập, tái xuất: 3 bên (giao dịch tam giác).\n' +
      '- Thuế quan:\n' +
      '  + Gia công quốc tế: Nghiễm nhiên được miễn thuế XNK (Đ16.6 Luật Thuế XNK 2016), chỉ đóng thuế phần NVL mua thêm trong nước thuộc diện chịu thuế.\n' +
      '  + Tạm nhập, tái xuất: Khi nhập về phải nộp thuế trước (hoặc bảo lãnh), khi thực xuất đi mới được hoàn thuế.\n' +
      '- Trách nhiệm rủi ro:\n' +
      '  + Gia công quốc tế: Chỉ chịu rủi ro hàng hóa khi mua đứt bán đoạn (nếu không thì bên giao chịu).\n' +
      '  + Tạm nhập, tái xuất: Bên kinh doanh TNTX chịu mọi rủi ro về hàng hóa.',
    reference: 'Điều 29 & 178 LTM 2005 · Đ16.6 Luật Thuế XNK 2016',
  },
  {
    id: 'gdtmqt-vd-29',
    number: 29,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Câu hỏi vấn đáp: Thuận lợi và bất lợi của Đấu giá quốc tế đối với người mua và người bán?',
    answer:
      '1. Đối với NGƯỜI MUA:\n' +
      '- Thuận lợi:\n' +
      '  + Cơ hội tiếp cận hàng hóa hiếm, độc quyền (tranh nghệ thuật, kim loại quý, máy móc chuyên dụng).\n' +
      '  + Giá minh bạch, hình thành công khai, ít bị "làm giá" so với đàm phán tay đôi.\n' +
      '  + Có thể mua rẻ hơn giá thị trường nếu ít người cạnh tranh.\n' +
      '  + Đa dạng lựa chọn trong cùng một phiên đấu giá và được xem trước hàng.\n' +
      '- Bất lợi:\n' +
      '  + Cạnh tranh gay gắt, dễ phải trả giá cao hơn dự kiến.\n' +
      '  + Phát sinh chi phí (phí tham dự, môi giới, vận chuyển quốc tế).\n' +
      '  + Nguy cơ rủi ro pháp lý giữa các nước, gian lận, hàng giả.\n' +
      '  + Bị giới hạn thời gian ra quyết định → áp lực tâm lý dễ trả giá quá cao.\n\n' +
      '2. Đối với NGƯỜI BÁN:\n' +
      '- Thuận lợi:\n' +
      '  + Tiếp cận nhiều người mua từ nhiều quốc gia → tăng khả năng bán nhanh.\n' +
      '  + Tối đa hóa giá bán nhờ cạnh tranh trả giá.\n' +
      '  + Tăng tính minh bạch, hạn chế mặc cả kéo dài.\n' +
      '  + Mở rộng thị trường quốc tế, xây dựng uy tín thương hiệu.\n' +
      '- Bất lợi:\n' +
      '  + Chi phí tổ chức cao (thuê tổ chức đấu giá, quảng bá, vận chuyển mẫu).\n' +
      '  + Không chắc chắn về kết quả: có thể bán giá thấp nếu ít người tham gia hoặc hàng kén khách.\n' +
      '  + Rủi ro pháp lý, thanh toán, vận chuyển, tranh chấp quốc tế.\n' +
      '  + Phụ thuộc vào trung gian đấu giá và chịu phí hoa hồng.',
    reference: 'Điều 185 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-30',
    number: 30,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Tiền đặt trước khi tham gia đấu giá (Điều 199 LTM 2005) có mức tối đa bao nhiêu? Quy định xử lý khi rút lại giá đã trả (Điều 204) và từ chối mua (Điều 205)?',
    answer:
      '1. Tiền đặt trước (Điều 199 LTM):\n' +
      '- Mức tối đa là 2% giá khởi điểm của hàng hóa đấu giá.\n' +
      '- Chức năng: Bảo đảm tính nghiêm túc của người đăng ký tham gia. Nếu đã nộp tiền đặt trước mà không dự cuộc đấu giá thì người tổ chức đấu giá có quyền thu khoản tiền đặt trước đó.\n\n' +
      '2. Rút lại giá đã trả (Điều 204 LTM):\n' +
      '- Đấu giá lên: Nếu người trả giá cao nhất rút ngay lại giá đã trả thì cuộc đấu giá tiếp tục từ giá của người trả giá liền kề trước đó (đấu giá xuống cũng tiếp tục từ giá đặt liền kề trước đó).\n' +
      '- Người rút lại giá không được tiếp tục tham gia đấu giá.\n' +
      '- Nếu giá bán cuối thấp hơn giá người rút đã trả → người rút phải trả khoản tiền chênh lệch cho người tổ chức đấu giá; nếu bán cao hơn thì không được hưởng chênh lệch.\n' +
      '- Nếu cuộc đấu giá không thành → người rút phải chịu chi phí bán đấu giá và mất tiền đặt trước.\n\n' +
      '3. Từ chối mua (Điều 205 LTM):\n' +
      '- Sau khi tuyên bố kết thúc cuộc đấu giá, người mua bị ràng buộc trách nhiệm; muốn từ chối mua phải được người bán chấp thuận và phải chịu mọi chi phí tổ chức bán đấu giá.\n' +
      '- Người trúng đấu giá từ chối mua sẽ không được hoàn trả tiền đặt trước (thuộc về người bán hàng).',
    reference: 'Điều 199, 204 & 205 Luật Thương mại 2005',
  },
  {
    id: 'gdtmqt-vd-31',
    number: 31,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'So sánh Đấu giá quốc tế và Đấu thầu quốc tế (Đối tượng, Mục đích, Phương thức tổ chức, Bảo đảm tham gia, Tiêu chí đánh giá, Bản chất pháp lý, Kết quả)?',
    answer:
      '- Khác biệt trực quan: Đấu giá thì sản phẩm nhìn thấy rồi, được xem trước rồi mới trả giá; còn Đấu thầu thì chưa nhìn thấy sản phẩm/dịch vụ, đánh giá qua hồ sơ năng lực (profile) và giải pháp kỹ thuật.\n' +
      '- Đối tượng:\n' +
      '  + Đấu giá: Chủ yếu hàng hóa hữu hình có sẵn (nguyên liệu, khoáng sản, nông sản, máy móc cũ, hàng tồn kho) hoặc tài sản tài chính.\n' +
      '  + Đấu thầu: Thường là dịch vụ, công trình, dự án, gói thầu xây lắp, mua sắm máy móc thiết bị đồng bộ.\n' +
      '- Mục đích:\n' +
      '  + Đấu giá: Bên bán muốn bán giá cao nhất (đấu giá lên) hoặc bán nhanh (đấu giá xuống); thị trường thuộc về người bán.\n' +
      '  + Đấu thầu: Bên mời thầu chọn nhà cung cấp có giá cạnh tranh nhất kèm năng lực kỹ thuật, chất lượng, tiến độ; thị trường thuộc về người mua.\n' +
      '- Phương thức tổ chức:\n' +
      '  + Đấu giá: Trực tiếp tại sàn hoặc gián tiếp/online công khai.\n' +
      '  + Đấu thầu: Đấu thầu rộng rãi hoặc hạn chế; trực tiếp hoặc đấu thầu điện tử (thường bỏ thầu kín).\n' +
      '- Bảo đảm tham gia:\n' +
      '  + Đấu giá: Đặt cọc trước khi đấu giá (tối đa 2% giá khởi điểm), không yêu cầu bảo đảm thực hiện hợp đồng kiểu gói thầu.\n' +
      '  + Đấu thầu: Bắt buộc có bảo đảm dự thầu (đặt cọc, ký quỹ, bảo lãnh ngân hàng tối đa 3% giá trị ước tính — Đ222 LTM); sau trúng thầu phải có bảo đảm thực hiện hợp đồng.\n' +
      '- Tiêu chí đánh giá:\n' +
      '  + Đấu giá: Duy nhất theo GIÁ (không xét năng lực kỹ thuật/tài chính).\n' +
      '  + Đấu thầu: Đánh giá ĐA TIÊU CHÍ (kỹ thuật, năng lực, kinh nghiệm, tiến độ, tài chính, giá cả).\n' +
      '- Bản chất pháp lý & Kết quả:\n' +
      '  + Đấu giá: Giao dịch mua bán hàng hóa qua cạnh tranh giá → người thắng ký HĐ mua hàng đúng giá đã trả.\n' +
      '  + Đấu thầu: Quy trình lựa chọn nhà thầu → nhà thầu trúng thầu ký HĐ thực hiện gói thầu/dự án.',
    reference: 'Điều 185–222 LTM 2005 · Luật Đấu thầu 2013',
  },
  {
    id: 'gdtmqt-vd-32',
    number: 32,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 1 · Phương thức giao dịch đặc biệt',
    question: 'Việt Nam có khuyến khích đấu thầu quốc tế không? (Căn cứ Điều 15 Luật Đấu thầu 2013)',
    answer:
      '⇒ KHÔNG khuyến khích tràn lan mà chỉ tổ chức đấu thầu quốc tế khi đáp ứng một trong các điều kiện chặt chẽ tại Điều 15 Luật Đấu thầu 2013 (nhằm bảo vệ nhà thầu trong nước):\n' +
      '1. Nhà tài trợ vốn cho gói thầu có yêu cầu tổ chức đấu thầu quốc tế.\n' +
      '2. Gói thầu mua sắm hàng hóa mà hàng hóa đó trong nước không sản xuất được, hoặc sản xuất được nhưng không đáp ứng yêu cầu về kỹ thuật, chất lượng, giá. (Trường hợp hàng hóa thông dụng, đã được nhập khẩu và chào bán tại VN thì KHÔNG tổ chức đấu thầu quốc tế).\n' +
      '3. Gói thầu cung cấp dịch vụ tư vấn, phi tư vấn, xây lắp, hỗn hợp mà nhà thầu trong nước không có khả năng đáp ứng yêu cầu thực hiện gói thầu.\n' +
      '4. Dự án đầu tư theo hình thức đối tác công tư (PPP), dự án đầu tư có sử dụng đất (trừ trường hợp hạn chế đầu tư theo pháp luật về đầu tư).',
    reference: 'Điều 15 Luật Đấu thầu 2013',
  },
  {
    id: 'gdtmqt-vd-33',
    number: 33,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Incoterms là gì (WHAT, WHO, WHEN, WHY) và mỗi quy tắc Incoterms cần trả lời được 4 câu hỏi chính nào?',
    answer:
      '1. Khái quát 4 chữ W:\n' +
      '- WHAT?: Tập quán thương mại quốc tế về vấn đề giao hàng giữa bên mua và bên bán.\n' +
      '- WHO?: Do ICC (Phòng Thương mại Quốc tế — tổ chức phi chính phủ) soạn thảo và ban hành.\n' +
      '- WHEN?: Lần đầu năm 1936 (cập nhật định kỳ, mới nhất là Incoterms 2020).\n' +
      '- WHY?: Thống nhất cách hiểu về phân chia nghĩa vụ, chi phí và rủi ro khi giao hàng giữa các thương nhân đến từ các quốc gia có tập quán/ngôn ngữ khác nhau.\n\n' +
      '2. 4 câu hỏi chính phải trả lời được với bất kỳ quy tắc Incoterms nào:\n' +
      '- Ai là người thuê phương tiện vận tải?\n' +
      '- Ai là người mua bảo hiểm?\n' +
      '- Ai là người làm thủ tục thông quan (XK/NK) và đóng thuế?\n' +
      '- Thời điểm và địa điểm chuyển giao rủi ro (và chi phí) ở đâu?',
    reference: 'Chương 2 · Tổng quan Incoterms® 2020',
  },
  {
    id: 'gdtmqt-vd-34',
    number: 34,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Nhận định Đúng/Sai 1: "Việc sử dụng các thuật ngữ \'delivery term\', \'shipment term\', \'payment term\' thể hiện đầy đủ nội hàm của Incoterms/Trade terms."',
    answer:
      '⇒ SAI.\n' +
      '- Incoterms bao hàm 10 nhóm nghĩa vụ đối xứng từ A1–A10 (người bán) và B1–B10 (người mua), rộng hơn nhiều so với từng thuật ngữ đơn lẻ.\n' +
      '- "Delivery term": Giao hàng chỉ nằm ở điều A2, là một phần của Incoterms.\n' +
      '- "Shipment term": Chỉ nói đến vận tải đường biển, không bao quát vận tải đa phương thức.\n' +
      '- "Payment term": Người ta hay nhầm vì trên hợp đồng điều kiện Incoterms thường ghi gắn liền với đơn giá (VD: 500 USD/tấn CIF Cát Lái, Incoterms 2020) — nó ảnh hưởng đến cấu thành giá bán (EXW giá thấp nhất, CIF giá cao hơn vì gồm cước + bảo hiểm) nhưng KHÔNG phải điều khoản thanh toán.',
    reference: 'Chương 2 · Nhận định Incoterms',
  },
  {
    id: 'gdtmqt-vd-35',
    number: 35,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Nhận định Đúng/Sai 2: "Các bên nên lựa chọn Incoterms là luật điều chỉnh cho hợp đồng mua bán hàng hóa quốc tế."',
    answer:
      '⇒ SAI.\n' +
      '- Incoterms KHÔNG phải là luật, mà chỉ là tập quán thương mại quốc tế có tính tùy nghi; muốn áp dụng các bên phải dẫn chiếu vào hợp đồng.\n' +
      '- Incoterms không có giá trị bắt buộc như luật và cũng không điều chỉnh toàn bộ các vấn đề pháp lý của hợp đồng (chuyển quyền sở hữu, vi phạm hợp đồng, bất khả kháng, giải quyết tranh chấp...).',
    reference: 'Chương 2 · Bản chất pháp lý Incoterms',
  },
  {
    id: 'gdtmqt-vd-36',
    number: 36,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Nhận định Đúng/Sai 3: "Việc không viện dẫn đến phiên bản Incoterms cụ thể sẽ được hiểu là các bên lựa chọn phiên bản Incoterms hiện hành."',
    answer:
      '⇒ SAI.\n' +
      '- Các phiên bản Incoterms (1990, 2000, 2010, 2020) KHÔNG phủ định lẫn nhau mà tồn tại độc lập và song song. Việc ICC ban hành Incoterms 2020 không bãi bỏ Incoterms 2010 hay 2000.\n' +
      '- Nhiều doanh nghiệp trong các ngành hàng đặc thù (nông sản, khoáng sản, dầu khí) vẫn chủ động dùng Incoterms 2000 hoặc 2010 vì quen thuộc.\n' +
      '- Do đó, không có cơ sở mặc định áp dụng phiên bản hiện hành; các bên bắt buộc phải dẫn chiếu rõ phiên bản Incoterms cụ thể trong hợp đồng.',
    reference: 'Chương 2 · Nguyên tắc dẫn chiếu Incoterms',
  },
  {
    id: 'gdtmqt-vd-37',
    number: 37,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Nhận định Đúng/Sai 4: "Incoterms chỉ áp dụng cho giao dịch thương mại quốc tế."',
    answer:
      '⇒ SAI.\n' +
      '- Trước đây Incoterms chủ yếu áp dụng cho giao dịch thương mại quốc tế, nhưng từ các phiên bản sau (2010, 2020), phạm vi áp dụng đã mở rộng cho cả giao dịch NỘI ĐỊA (đặc biệt trong các khối liên minh kinh tế lớn hoặc giao dịch nội địa có đi qua khu vực hải quan riêng).',
    reference: 'Chương 2 · Phạm vi áp dụng Incoterms 2020',
  },
  {
    id: 'gdtmqt-vd-38',
    number: 38,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Tại sao điều kiện EXW lại thích hợp với giao dịch nội địa? Biến thể EXW-Loaded có dùng được không?',
    answer:
      '- Trong EXW, người bán giao hàng ngay tại cơ sở của mình và không làm thủ tục thông quan xuất khẩu; người mua phải tự thu xếp vận tải nội địa và thông quan XK tại nước người bán — điều này thường khó khăn cho người mua nước ngoài nhưng rất thuận tiện trong giao dịch nội địa (hoặc giao dịch qua biên giới hải quan nhưng không qua biên giới quốc gia).\n' +
      '- Về biến thể EXW-Loaded: Có thể thỏa thuận dùng nhưng cần phân định thật rõ rủi ro khi bốc hàng thuộc về ai ("at Buyer\'s risk" hay "at Seller\'s risk") vì đây không phải là quy tắc chuẩn trong Incoterms.',
    reference: 'Chương 2 · Nhóm E (EXW)',
  },
  {
    id: 'gdtmqt-vd-39',
    number: 39,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Phân biệt Pre-Carriage, Main-Carriage và On-Carriage trong vận tải quốc tế?',
    answer:
      '- Pre-Carriage (Vận tải chặng đầu): Chuyên chở trên lãnh thổ nước người bán để đưa hàng từ xưởng/kho tới điểm giao cho phương tiện vận chuyển chính của hành trình.\n' +
      '- Main-Carriage (Vận tải chặng chính): Vận chuyển quốc tế bằng phương tiện chính (tàu biển, máy bay, tàu hỏa xuyên biên giới, xe tải xuyên quốc gia).\n' +
      '- On-Carriage (Vận tải chặng cuối): Sau khi hàng đến cảng/điểm đến, được dỡ ra và làm thủ tục thông quan nhập khẩu rồi đưa lên phương tiện vận chuyển về kho/cơ sở người mua.',
    reference: 'Chương 2 · Nhóm F (FCA)',
  },
  {
    id: 'gdtmqt-vd-40',
    number: 40,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'BTVN: Phân biệt FCA với EXW Loaded? (Điểm giống, khác về chuyển giao rủi ro, nghĩa vụ thông quan và nghĩa vụ thông báo)',
    answer:
      '1. Giống nhau:\n' +
      '- Đều dùng cho vận tải đa phương thức.\n' +
      '- Nếu địa điểm giao hàng của FCA là tại cơ sở người bán thì địa điểm giao hàng trùng khớp với EXW Loaded.\n\n' +
      '2. Khác nhau:\n' +
      '- Thời điểm chuyển giao rủi ro khi bốc hàng:\n' +
      '  + FCA (tại cơ sở người bán): Chi phí và rủi ro bốc hàng lên PTVT của người mua thuộc về NGƯỜI BÁN cho tới khi bốc xong.\n' +
      '  + EXW Loaded: Không phải điều kiện chuẩn của Incoterms nên rủi ro khi bốc hàng do các bên phải tự quy định rõ trong hợp đồng (nếu không dễ phát sinh tranh chấp).\n' +
      '- Nghĩa vụ thông quan xuất khẩu:\n' +
      '  + FCA: Người bán làm thủ tục thông quan xuất khẩu.\n' +
      '  + EXW Loaded: Người bán không làm thủ tục thông quan xuất khẩu (người mua làm).\n' +
      '- Nghĩa vụ thông báo của các bên trong FCA cũng được Incoterms quy định chi tiết và rõ ràng hơn so với biến thể tự đặt EXW Loaded.',
    reference: 'Chương 2 · So sánh FCA vs EXW Loaded',
  },
  {
    id: 'gdtmqt-vd-41',
    number: 41,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Trong FAS, đặt hàng hóa "dọc mạn con tàu" được hiểu như thế nào? Trường hợp tàu quá lớn hoặc cảng nông không cập cầu cảng được thì xử lý ra sao?',
    answer:
      '- Đặt hàng dọc mạn con tàu (Free Alongside Ship): Hàng hóa phải được giao tại vị trí mà cần cẩu của tàu (hoặc thiết bị xếp hàng) với tới được, ngay dọc theo mạn tàu do người mua chỉ định.\n' +
      '- Trường hợp tàu quá to hoặc cảng quá nông không cập được cầu cảng (quay): Người bán phải thuê xà lan chuyển hàng ra đến sát mạn tàu → phát sinh chi phí lõng hàng (lighterage charges) do người bán chịu.',
    reference: 'Chương 2 · Nhóm F (FAS)',
  },
  {
    id: 'gdtmqt-vd-42',
    number: 42,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question:
      'Trong FOB: (1) Nếu hàng bị rơi trong quá trình bốc hàng và rớt xuống sàn tàu, hoặc chỉ mới một phần hàng được đặt lên tàu gặp rủi ro thì ai chịu trách nhiệm? (2) Chứng từ giao hàng (A6) của FOB khác gì so với FCA và FAS?',
    answer:
      '1. Rủi ro khi bốc hàng lên tàu trong FOB:\n' +
      '- Theo A3 FOB Incoterms 2020, người mua chỉ chịu rủi ro SAU KHI toàn bộ hàng hóa đã được xếp an toàn lên trên tàu và đảm bảo đủ số lượng, chất lượng.\n' +
      '- Do đó, nếu hàng bị rơi trong quá trình bốc hàng xuống sàn tàu gây thiệt hại hoặc mới đặt được một phần hàng lên tàu mà gặp rủi ro ⇒ NGƯỜI BÁN chịu trách nhiệm.\n\n' +
      '2. Chứng từ giao hàng (A6) của FOB vs FCA/FAS:\n' +
      '- Trong FCA, FAS: Người bán chỉ cần cung cấp chứng từ giao hàng thông thường (như FCR); nếu cần chứng từ vận tải (B/L) thì yêu cầu người mua hỗ trợ với chi phí và rủi ro thuộc về người mua.\n' +
      '- Trong FOB: Trên thực tiễn, để chứng minh hàng đã giao lên tàu thì bắt buộc phải là Chứng từ vận tải B/L on-board (có khả năng chuyển nhượng, ghi đúng tên hàng, ngày giao hàng) và CHI PHÍ lấy B/L do NGƯỜI BÁN chịu (dù người mua là bên thuê tàu).',
    reference: 'Chương 2 · Nhóm F (FOB — A2, A3, A6)',
  },
  {
    id: 'gdtmqt-vd-43',
    number: 43,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Review 1 (Incoterms): Hợp đồng có quy định "EXW Loaded Bangkok Incoterms 2020". Hiểu như thế nào về quy định này? Có nên quy định như vậy không?',
    answer:
      '⇒ KHÔNG nên quy định như vậy:\n' +
      '- Ghi "Bangkok" chưa hợp lý: Với EXW phải ghi địa chỉ giao hàng thật cụ thể (tên nhà xưởng, kho, số đường), chỉ ghi "Bangkok" thì không biết đến địa điểm cụ thể nào để lấy hàng.\n' +
      '- "EXW Loaded" không có trong 11 quy tắc chuẩn của Incoterms 2020 → nếu chỉ viết như thế, khi xảy ra tranh chấp trong quá trình bốc hàng sẽ không thể phân định rủi ro bằng Incoterms.\n' +
      '- Nếu vẫn muốn dùng biến thể này thì bắt buộc phải ghi thêm bên nào chịu rủi ro khi bốc hàng (+ At Buyer\'s risk / At Seller\'s risk), hoặc tốt hơn là chuyển sang dùng FCA tại xưởng người bán.',
    reference: 'Chương 2 · Review Nhóm E & F',
  },
  {
    id: 'gdtmqt-vd-44',
    number: 44,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Review 2 (Incoterms): Điều kiện EXW thường được sử dụng trong những trường hợp nào?',
    answer:
      '- Vận tải đa phương thức (hoặc giao dịch nội địa).\n' +
      '- Người mua có đầy đủ khả năng tự làm thủ tục hải quan xuất khẩu và thuê vận tải tại nước người bán.\n' +
      '- Doanh nghiệp bán có quy mô nhỏ, ít kinh nghiệm xuất khẩu.\n' +
      '- Thị trường thuộc về người bán (người bán có vị thế đàm phán cao).\n' +
      '- Người mua có trụ sở/chi nhánh/đại lý tại nước người bán.\n' +
      '- Các doanh nghiệp thường dùng EXW để gom hàng từ nhiều nhà cung cấp khác nhau.',
    reference: 'Chương 2 · Review EXW',
  },
  {
    id: 'gdtmqt-vd-45',
    number: 45,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Review 3 (Incoterms): Trong hợp đồng FCA, thời hạn giao hàng là "tuần thứ 3 tháng 8 năm 2025". Theo đó người bán được quyền giao hàng trong ngày nào trong thời hạn đã thỏa thuận. Nhận định trên đúng hay sai? Giải thích.',
    answer:
      '⇒ SAI.\n' +
      '- Trong FCA (thuộc nhóm F, người mua thuê phương tiện vận tải), việc giao hàng vào ngày cụ thể nào trong khoảng thời gian thỏa thuận là do NGƯỜI MUA quyết định và thông báo cho người bán (căn cứ các điều khoản A2, B2, B10).\n' +
      '- Chỉ trong trường hợp người mua không thông báo ngày cụ thể thì người bán mới giao vào ngày cuối cùng của khoảng thời gian đã thỏa thuận (và vẫn phải lưu ý tập quán tại cảng/địa điểm giao hàng).',
    reference: 'Chương 2 · FCA (A2, B2, B10)',
  },
  {
    id: 'gdtmqt-vd-46',
    number: 46,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'So sánh điểm giống và khác nhau giữa FOB và CFR? Trong CFR, nếu người bán giành quyền thuê phương tiện vận tải thì có những ưu điểm gì?',
    answer:
      '1. So sánh FOB và CFR:\n' +
      '- Giống nhau: Các nghĩa vụ A2 (giao hàng lên tàu), A3 (chuyển giao rủi ro khi hàng đặt an toàn lên tàu tại cảng đi), A5 (bảo hiểm không bắt buộc), A6 (đều dùng B/L on-board).\n' +
      '- Khác nhau:\n' +
      '  + Thuê PTVT (A4): FOB do người mua thuê; CFR do người bán thuê và trả cước đến cảng đích.\n' +
      '  + Hình thức ghi địa điểm: FOB + cảng đi (VD: FOB London); CFR + cảng đến (VD: CFR Rotterdam).\n' +
      '  + Chứng từ vận tải: Trong FOB người mua ký HĐVT với hãng tàu nhưng người bán lấy B/L (chi phí người bán trả); trong CFR người bán trực tiếp ký HĐVT và bắt buộc cung cấp B/L on-board với chi phí người bán chịu.\n\n' +
      '2. Ưu điểm khi giành quyền thuê phương tiện vận tải trong CFR:\n' +
      '- Tận dụng mạng lưới đối tác logistics và hãng tàu uy tín lâu năm để có giá cước ưu đãi hơn.\n' +
      '- Tạo công ăn việc làm cho các hãng tàu và doanh nghiệp logistics trong nước, hỗ trợ nhau cùng phát triển.\n' +
      '- Chủ động hơn nhiều trong kế hoạch giao hàng thay vì bị động chờ tàu do người mua chỉ định (tránh tình trạng tàu chậm đến phải lưu kho bãi cảng phát sinh rủi ro).',
    reference: 'Chương 2 · So sánh FOB vs CFR',
  },
  {
    id: 'gdtmqt-vd-47',
    number: 47,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Trong CIF, tại sao giá trị bảo hiểm tối thiểu phải bằng 110% tổng giá CIF? Các yêu cầu chính về nghĩa vụ mua bảo hiểm của người bán theo CIF là gì?',
    answer:
      '1. Tại sao giá trị bảo hiểm tối thiểu = 110% tổng giá CIF?\n' +
      '- Tổng giá CIF = Cost + Insurance + Freight.\n' +
      '- Cộng thêm 10% là ước tính phần lợi nhuận kỳ vọng trung bình của một giao dịch thương mại quốc tế: nếu rủi ro tổn thất xảy ra trên đường vận chuyển, người mua ngoài việc được bù đắp giá trị lô hàng (100% CIF) vẫn được hưởng khoản lợi nhuận dự kiến (10%).\n' +
      '- Lưu ý: 110% chỉ là mức tối thiểu; thực chất người bán đứng ra mua nhưng người trả tiền bảo hiểm (tính trong giá CIF) là người mua.\n\n' +
      '2. Các yêu cầu chính về nghĩa vụ mua bảo hiểm theo CIF Incoterms 2020:\n' +
      '- Điều kiện mặc định: Điều kiện C của Institute Cargo Clauses (ICC — LMA/IUA), vì CIF thường dùng cho hàng rời đường biển giá trị không quá cao (muốn điều kiện A, B hoặc bảo hiểm chiến tranh/đình công phải thỏa thuận riêng và người mua trả phí bổ sung).\n' +
      '- Mua tại công ty bảo hiểm có uy tín, bằng đồng tiền của hợp đồng.\n' +
      '- Cho phép người mua (hoặc bất kỳ ai có lợi ích bảo hiểm khi mua bán theo chuỗi) có quyền trực tiếp đòi công ty bảo hiểm bồi thường.\n' +
      '- Thời hạn bảo hiểm: Bảo vệ hàng hóa suốt quá trình vận chuyển từ cảng giao hàng quy định đến ít nhất là cảng dỡ hàng.\n' +
      '- Cung cấp cho người mua giấy chứng nhận bảo hiểm (Insurance Certificate) hoặc đơn bảo hiểm (Insurance Policy).',
    reference: 'Chương 2 · CIF (A5 — Institute Cargo Clauses)',
  },
  {
    id: 'gdtmqt-vd-48',
    number: 48,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'So sánh CIP và CIF về mặt bảo hiểm? Tại sao trong Incoterms 2020 người bán CIP phải mua bảo hiểm điều kiện cao nhất (loại A) còn CIF chỉ cần loại C?',
    answer:
      '1. So sánh CIP và CIF:\n' +
      '- Giống nhau: Đều do người bán mua bảo hiểm (tối thiểu 110% giá trị) cho lợi ích của người mua.\n' +
      '- Loại bảo hiểm mặc định:\n' +
      '  + CIP: Bảo hiểm loại A (phạm vi cao nhất — All Risks; có thể thỏa thuận thêm A+ như SRCC).\n' +
      '  + CIF: Bảo hiểm loại C (mức tối thiểu cơ bản).\n' +
      '- Hiệu lực & phạm vi bảo hiểm:\n' +
      '  + CIP: Từ khi giao cho người chuyên chở đầu tiên (có thể ngay tại cơ sở người bán) đến ít nhất nơi đến quy định (vận tải đa phương thức → phạm vi bảo hiểm rộng và bao quát hơn).\n' +
      '  + CIF: Từ khi hàng đặt an toàn lên tàu tại cảng đi đến ít nhất cảng dỡ hàng (chỉ đường biển/thủy nội địa).\n' +
      '- Cách quy định: CIP + địa điểm đích quy định (không nhất thiết là cảng); CIF + tên cảng đến.\n\n' +
      '2. Lý do CIP yêu cầu loại A còn CIF chỉ cần loại C:\n' +
      '- CIF chủ yếu áp dụng cho hàng rời (nông sản, khoáng sản, nguyên liệu) đi đường biển với giá trị đơn vị không quá cao.\n' +
      '- CIP áp dụng cho vận tải đa phương thức, thường là hàng thành phẩm, hàng công nghiệp có giá trị cao hoặc hàng có thời gian sử dụng ngắn (dễ hư hỏng/tổn thất lớn) nên cần mức bảo vệ toàn diện nhất là điều kiện A.',
    reference: 'Chương 2 · So sánh CIP vs CIF (Incoterms 2020)',
  },
  {
    id: 'gdtmqt-vd-49',
    number: 49,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Tại sao trong hợp đồng nhóm C (CFR, CIF, CPT, CIP) không nên quy định thời gian hàng đến mà chỉ nên quy định thời gian gửi hàng?',
    answer:
      '- Trong nhóm C có 2 điểm tới hạn tách biệt: điểm chuyển giao rủi ro (tại nước người bán khi giao cho người chuyên chở/lên tàu) và điểm phân chia chi phí (tại cảng/điểm đến).\n' +
      '- Nếu ghi thời gian hàng đến (VD: "Shipment to be arrived at discharging port before..."), người bán tự ràng buộc thêm trách nhiệm pháp lý mà mình không kiểm soát được: trên hành trình biển, tàu đến chậm là do người chuyên chở chứ không phải lỗi của người bán, trong khi mọi rủi ro đã chuyển sang người mua sau khi xếp hàng lên tàu.\n' +
      '- Do đó, nhóm C chỉ ràng buộc thời gian gửi hàng/giao hàng tại nước xuất khẩu. Nếu người mua muốn người bán chịu trách nhiệm về thời điểm hàng thực sự đến đích thì phải chuyển sang dùng NHÓM D.',
    reference: 'Chương 2 · Lưu ý chung Nhóm C',
  },
  {
    id: 'gdtmqt-vd-50',
    number: 50,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question:
      'Trong điều kiện DAP: (1) Nếu điểm đến quy định không nêu cụ thể (VD: chỉ ghi "Gia Lâm, Hà Nội") thì xử lý ra sao? (2) Rủi ro dỡ hàng do ai chịu? (3) Nếu hàng lưu tại cảng do người mua chưa làm thủ tục hải quan nhập khẩu khiến người bán chưa giao được hàng đến đích thì ai chịu rủi ro?',
    answer:
      '1. Điểm đến không nêu cụ thể: Người bán được quyền chọn điểm giao hàng thuận tiện nhất cho mình trong khu vực nơi đến quy định đó.\n' +
      '2. Rủi ro dỡ hàng: Trong DAP, người bán đặt hàng dưới sự định đoạt của người mua trên PTVT đến, sẵn sàng để dỡ → NGƯỜI MUA chịu rủi ro trong quá trình dỡ hàng (và trả phí dỡ nếu chưa nằm trong giá cước; ngay cả khi phí dỡ nằm trong giá cước do hãng vận chuyển thực hiện thì rủi ro dỡ hàng vẫn thuộc người mua làm việc với người chuyên chở).\n' +
      '3. Hàng lưu tại cảng do người mua không làm thủ tục HQ nhập khẩu:\n' +
      '→ NGƯỜI MUA chịu rủi ro. Về nguyên tắc người bán phải giao tại nơi đến mới chuyển rủi ro, nhưng vì thủ tục nhập khẩu là nghĩa vụ của người mua (B7), nên theo điều B3(a) khi người mua vi phạm nghĩa vụ thông quan NK làm cản trở việc giao hàng thì rủi ro chuyển sớm sang người mua.',
    reference: 'Chương 2 · DAP (A2, A4, B3, B7)',
  },
  {
    id: 'gdtmqt-vd-51',
    number: 51,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'So sánh DDP với DAP và so sánh DPU với DDP?',
    answer:
      '1. So sánh DDP và DAP:\n' +
      '- Mức độ nghĩa vụ: DDP là điều kiện có nghĩa vụ của người bán cao nhất và của người mua thấp nhất (người mua chỉ việc dỡ hàng xuống).\n' +
      '- Nghĩa vụ thông quan:\n' +
      '  + DDP: Người bán làm cả thủ tục thông quan Xuất khẩu + Nhập khẩu (và nộp thuế NK).\n' +
      '  + DAP: Người bán chỉ làm thông quan Xuất khẩu; Người mua làm thông quan Nhập khẩu.\n' +
      '- Nếu không giao được hàng do không làm được thủ tục nhập khẩu: DDP thì người bán chịu; DAP thì người mua chịu.\n\n' +
      '2. So sánh DPU và DDP:\n' +
      '- Nghĩa vụ dỡ hàng:\n' +
      '  + DPU (Delivered at Place Unloaded): Người bán CÓ nghĩa vụ và chịu rủi ro dỡ hàng xuống tại nơi đến (lưu ý người bán chỉ nên chọn DPU khi chắc chắn đủ năng lực, phương tiện kiểm soát việc dỡ hàng).\n' +
      '  + DDP: Người bán KHÔNG có nghĩa vụ dỡ hàng xuống.\n' +
      '- Thủ tục thông quan:\n' +
      '  + DPU: Người bán làm thông quan XK; người mua làm thông quan NK.\n' +
      '  + DDP: Người bán làm cả thông quan XK và NK.',
    reference: 'Chương 2 · Nhóm D (DAP, DPU, DDP)',
  },
  {
    id: 'gdtmqt-vd-52',
    number: 52,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question:
      'Review Hợp đồng ghi "CNF Bangkok, Port, Thailand" cho hàng đóng container: (1) Nhận xét về mặt hình thức? (2) Nếu là người bán nên chuyển sang điều khoản nào? (3) Có nên chuyển từ CFR sang FCA không? (4) So sánh chứng từ vận tải của FOB và CFR?',
    answer:
      '1. Nhận xét về hình thức:\n' +
      '- Thiếu dẫn chiếu phiên bản Incoterms cụ thể (VD: Incoterms 2020).\n' +
      '- Trong 11 điều kiện Incoterms hiện đại không còn ký hiệu "CNF" (ký hiệu cũ từ những năm 80, nay đã đổi thành CFR).\n\n' +
      '2. Lựa chọn điều khoản tối ưu hơn cho người bán khi giao hàng container:\n' +
      '- Không nên dùng CFR vì hàng container phải giao tại bãi container (CY); khoảng thời gian từ CY đến khi cẩu lên tàu nằm ngoài tầm kiểm soát của người bán nên dễ phát sinh mất mát, hư hỏng mà người bán vẫn phải chịu rủi ro.\n' +
      '→ Nên chuyển sang CPT (trong cùng nhóm C) để chuyển giao rủi ro sớm hơn ngay khi giao cho người chuyên chở đầu tiên.\n\n' +
      '3. Có chuyển từ CFR sang FCA được không?\n' +
      '- Không nên tự ý đổi ngang từ nhóm C sang nhóm F, vì nghĩa vụ của hai bên ở nhóm C và nhóm F hoàn toàn khác nhau (người thuê PTVT, phân bổ chi phí, chứng từ, giá bán khác hẳn nhau → phải đàm phán lại giá từ đầu).\n' +
      '- Quy tắc khi trả lời vấn đáp: Đề xuất điều khoản tối ưu hơn thì nên đề xuất TRONG CÙNG NHÓM (nhóm F → đổi trong F; nhóm C → đổi trong C).\n\n' +
      '4. So sánh chứng từ vận tải FOB và CFR:\n' +
      '- Giống nhau: Đều là Bill of Lading (B/L on-board).\n' +
      '- Khác nhau:\n' +
      '  + FOB: Người mua ký HĐVT với hãng tàu nhưng người bán lấy B/L để chứng minh đã giao hàng (chi phí lấy B/L người bán chịu); về lý thuyết Incoterms nhóm F chỉ yêu cầu chứng từ giao hàng, nhưng thực tiễn FOB là ngoại lệ cần B/L on-board.\n' +
      '  + CFR: Người bán trực tiếp thuê tàu, bắt buộc lấy và cung cấp B/L on-board bằng chi phí của người bán.',
    reference: 'Chương 2 · Review thực hành Incoterms',
  },
  {
    id: 'gdtmqt-vd-53',
    number: 53,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 2 · Incoterms 2020',
    question: 'Những tranh chấp thường gặp khi doanh nghiệp Việt Nam "xuất FOB, nhập CIF" là gì?',
    answer:
      '- Khi XUẤT FOB:\n' +
      '  + Tàu không vào được cảng (phát sinh chi phí lõng hàng).\n' +
      '  + Người chuyên chở chậm cấp vận đơn B/L (do người nhập khẩu chưa trả cước).\n' +
      '  + Bị phạt xếp chậm (demurrage).\n' +
      '  + Rủi ro gặp tàu già (người mua thuê tàu cũ kém chất lượng).\n' +
      '- Khi NHẬP CIF:\n' +
      '  + Tàu không vào được cảng dỡ hàng.\n' +
      '  + Người chuyên chở không cấp lệnh giao hàng D/O.\n' +
      '  + Bị phạt dỡ chậm.',
    reference: 'Chương 2 · Tranh chấp xuất FOB, nhập CIF',
  },
  {
    id: 'gdtmqt-vd-54',
    number: 54,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Căn cứ vào Luật Thương mại 2005 (Điều 27), yếu tố nào xác định tính quốc tế của MBHHQT? Nhìn vào đồng tiền thanh toán có xác định được HĐMBHHQT không?',
    answer:
      '1. Yếu tố xác định tính quốc tế theo Điều 27 Luật Thương mại 2005:\n' +
      '- LTM 2005 quy định: "Mua bán hàng hóa quốc tế được thực hiện dưới các hình thức xuất khẩu, nhập khẩu, tạm nhập tái xuất, tạm xuất tái nhập và chuyển khẩu" → Tính quốc tế thể hiện ở ĐỐI TƯỢNG CỦA HỢP ĐỒNG (hàng hóa có sự dịch chuyển qua biên giới quốc gia hoặc qua khu vực hải quan riêng).\n\n' +
      '2. Nhìn vào đồng tiền có xác định được HĐMBHHQT không?\n' +
      '- KHÔNG thể chỉ nhìn vào đồng tiền để xác định tính quốc tế của hợp đồng.\n' +
      '- Lý do: Đồng tiền thường là ngoại tệ với ít nhất một bên, nhưng vẫn có ngoại lệ hai nước dùng chung một đồng tiền trong liên minh tiền tệ (VD: các nước Eurozone dùng EUR) mà giao dịch vẫn là HĐMBHHQT. Do đó phải căn cứ vào trụ sở thương mại của chủ thể (theo CISG) hoặc sự dịch chuyển của hàng hóa (theo LTM 2005).',
    reference: 'Điều 27 Luật Thương mại 2005 · Điều 1 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-55',
    number: 55,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Hong Kong và Macau có được xem là "quốc gia thành viên" của CISG với tư cách là đặc khu hành chính của Trung Quốc không?',
    answer:
      '→ KHÔNG.\n' +
      '- Vì cả Hong Kong và Macau không phải là quốc gia có chủ quyền, mà là các "đặc khu hành chính" của Trung Quốc.\n' +
      '- Tuy nhiên, CISG có hiệu lực áp dụng tại Đặc khu hành chính Hong Kong từ ngày 01/12/2022 (áp dụng khi có giao dịch giữa Hong Kong và một quốc gia thành viên khác ngoài Trung Quốc đại lục); còn Macau thì không có tuyên bố áp dụng tương tự.',
    reference: 'Chương 3 · CISG 1980 (Lưu ý quốc gia thành viên)',
  },
  {
    id: 'gdtmqt-vd-56',
    number: 56,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Áp dụng CISG 1980 có mấy trường hợp? CISG có phải là "vòng kim cô pháp lý" bắt buộc đối với các nước thành viên không?',
    answer:
      '1. Có 4 trường hợp áp dụng CISG:\n' +
      '- TH1: Khi các bên tự thỏa thuận lựa chọn CISG làm luật áp dụng cho hợp đồng.\n' +
      '- TH2: Khi theo các quy tắc của Tư pháp quốc tế (TPQT), luật được dẫn chiếu áp dụng là luật của một quốc gia thành viên CISG (Điều 1.1b CISG — VD: VN ký với Thái Lan chưa gia nhập CISG nhưng chọn luật nước thành viên CISG).\n' +
      '- TH3: Khi các bên có trụ sở thương mại tại các quốc gia khác nhau đều là thành viên của CISG (Điều 1.1a CISG — kể cả khi quốc tịch không phải thành viên nhưng trụ sở thương mại đặt tại nước thành viên).\n' +
      '- TH4: Khi cả 2 bên đều thuộc quốc gia thành viên CISG nhưng vẫn đặt câu hỏi có bắt buộc dùng hay không.\n\n' +
      '2. CISG có phải là "vòng kim cô pháp lý" không?\n' +
      '→ KHÔNG. Theo Điều 6 CISG (quyền chủ động loại trừ — Opt-out): "Các bên có thể loại trừ việc áp dụng Công ước này hoặc, không trái với Điều 12, loại trừ hoặc thay đổi hiệu lực của bất kỳ điều khoản nào của Công ước này." Do đó các bên hoàn toàn có thể ghi rõ trong hợp đồng không áp dụng CISG.',
    reference: 'Điều 1 & Điều 6 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-57',
    number: 57,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống 1 (VIAC 197/19 HCM): Hợp đồng mua bán hàng hóa được ký kết vào năm 2019 giữa một DN Đài Loan và một DN Việt Nam có quy định: "Luật điều chỉnh hợp đồng này là luật Việt Nam". Thỏa thuận này có được xem là sự loại trừ CISG không?',
    answer:
      '→ CHƯA (Không được xem là loại trừ CISG).\n' +
      '- Lý do: Không có điều khoản cụ thể, trực tiếp tuyên bố loại trừ CISG.\n' +
      '- Hơn nữa, vào năm 2019 CISG đã có hiệu lực tại Việt Nam và trở thành một bộ phận của hệ thống "luật Việt Nam" (bên cạnh các bộ luật quốc gia). Do đó, việc chọn "luật Việt Nam" không loại trừ CISG mà CISG vẫn được áp dụng.',
    reference: 'Án lệ VIAC 197/19 HCM · Điều 6 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-58',
    number: 58,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống 2 (VIAC 12/19 HN): HĐ mua bán nhựa đường giữa DN Việt Nam và DN Polynesie (lãnh thổ thuộc CH Pháp tại Tahiti) có quy định về điều khoản luật áp dụng: "The INCOTERMS 2000 will be used for this contract". Thỏa thuận này có được xem là sự loại trừ CISG không?',
    answer:
      '→ CHƯA có ý loại trừ CISG.\n' +
      '- Vì Incoterms chỉ là tập quán thương mại quốc tế về giao hàng, không phải là luật điều chỉnh hợp đồng và trong câu trên hoàn toàn không có nội dung nào ghi loại trừ CISG.\n' +
      '- Đồng thời, ghi như vậy là chưa đủ luật để điều chỉnh toàn diện các vấn đề pháp lý của hợp đồng.',
    reference: 'Án lệ VIAC 12/19 HN · Điều 6 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-59',
    number: 59,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống 3: Các thỏa thuận sau có được xem là loại trừ CISG không?\n' +
      '1. HĐ mua bán HH giữa DN VN và DN Malaysia quy định: "Luật áp dụng cho HĐ này là Luật của Vương Quốc Anh."\n' +
      '2. HĐ mua bán HH giữa DN VN và DN Đức quy định: "Luật áp dụng cho HĐ này là Luật của bang New York."',
    answer:
      '1. Chọn Luật của Vương Quốc Anh:\n' +
      '→ ĐƯỢC xem là đã loại trừ CISG. Bởi vì Vương Quốc Anh chưa phải là quốc gia thành viên của CISG, nên hệ thống pháp luật của Anh không bao gồm CISG.\n\n' +
      '2. Chọn Luật của bang New York:\n' +
      '→ CHƯA được xem là loại trừ CISG. Vì New York là một bang thuộc Hoa Kỳ, mà Hoa Kỳ là quốc gia thành viên của CISG → CISG là một bộ phận của pháp luật Hoa Kỳ nên vẫn được áp dụng.',
    reference: 'Điều 1 & Điều 6 CISG 1980',
  },
  {
    id: 'gdtmqt-vd-60',
    number: 60,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Trường hợp 4 (BP Oil Intl Ltd v. Empresa Estatal): PetroEcuador ký hợp đồng xuất khẩu dầu thô với BP (US), muốn loại trừ CISG và áp dụng luật Ecuador. Tư vấn soạn thảo điều khoản luật áp dụng giữa 2 phương án:\n' +
      '- Phương án 1: "CISG không được áp dụng cho hợp đồng này."\n' +
      '- Phương án 2: "Luật áp dụng cho hợp đồng này là luật của nước Cộng hòa Ecuador."',
    answer:
      '- Đánh giá:\n' +
      '  + Phương án 1: Loại trừ được CISG nhưng bị thiếu vì không ghi rõ sẽ áp dụng luật nào thay thế để điều chỉnh hợp đồng.\n' +
      '  + Phương án 2: Không thể hiện được việc loại trừ CISG vì Ecuador là quốc gia thành viên tham gia CISG (nên luật Ecuador đã bao gồm CISG).\n' +
      '- Đề xuất soạn thảo chuẩn: Phải KẾT HỢP cả hai vế — nêu rõ việc loại trừ CISG VÀ chỉ định rõ luật quốc gia điều chỉnh:\n' +
      '  ⇒ "CISG không được áp dụng cho hợp đồng này và luật áp dụng cho hợp đồng này là luật của nước Cộng hòa Ecuador."',
    reference: 'Án lệ BP Oil Intl Ltd v. Empresa Estatal · Điều 6 CISG',
  },
  {
    id: 'gdtmqt-vd-61',
    number: 61,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Không đăng ký kinh doanh xuất nhập khẩu thì thương nhân Việt Nam có được phép kinh doanh XNK không? Giám đốc có mặc nhiên được ký HĐMBHHQT không?',
    answer:
      '1. Quyền kinh doanh XNK khi không đăng ký ngành nghề XNK:\n' +
      '- Thương nhân Việt Nam ĐƯỢC KINH DOANH XNK KHÔNG PHỤ THUỘC VÀO NGÀNH NGHỀ ĐĂNG KÝ KINH DOANH (theo Luật Quản lý ngoại thương 2017 & Nghị định 69/2018/NĐ-CP), trừ các mặt hàng cấm XNK, hàng tạm ngừng XNK hoặc hàng XNK có điều kiện (cần giấy phép).\n\n' +
      '2. Giám đốc có mặc nhiên được ký HĐMBHHQT không?\n' +
      '- Chưa chắc! Người có thẩm quyền ký kết đối với pháp nhân phải là NGƯỜI ĐẠI DIỆN THEO PHÁP LUẬT (hoặc người đại diện theo ủy quyền hợp pháp có quy định rõ phạm vi và thời hạn ủy quyền).\n' +
      '- Có trường hợp Giám đốc không phải là người đại diện theo pháp luật (ví dụ Chủ tịch HĐQT mới là đại diện theo pháp luật), nên phải kiểm tra chính xác giấy đăng ký kinh doanh / điều lệ công ty.\n' +
      '- Lưu ý: Nếu người không có thẩm quyền ký nhưng người có thẩm quyền biết mà không phản đối thì hợp đồng vẫn có thể có hiệu lực.',
    reference: 'Luật Quản lý ngoại thương 2017 · NĐ 69/2018 · BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-62',
    number: 62,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống thẩm quyền ký kết: Tháng 2/2003, Công ty CP kết cấu thép xây dựng (A — VN) do ông Ngô Văn Kèn (Giám đốc Xí nghiệp Kinh doanh Kim khí — đơn vị thành viên) ký HĐ mua thép cuộn với Mechel Metal Supply Ltd (B — Liechtenstein). A không mở L/C và không nhận hàng, B kiện ra Trọng tài ICC. A lập luận HĐ vô hiệu do ông Kèn không phải đại diện hợp pháp và không báo cáo lãnh đạo; B lập luận ông Kèn từng có giấy ủy quyền ký 1 HĐ trước đó nên đây là "ủy quyền mặc nhiên" và ông Kèn khai đã báo cáo miệng qua điện thoại. Hợp đồng có hiệu lực không?',
    answer:
      '⇒ Hợp đồng bị tuyên VÔ HIỆU vì ông Kèn không có thẩm quyền ký kết.\n' +
      '- Pháp luật Việt Nam KHÔNG công nhận "ủy quyền mặc nhiên": việc ủy quyền phải có thời hạn và phạm vi rõ ràng (ủy quyền từng lần hoặc theo giấy ủy quyền còn hiệu lực).\n' +
      '- Giấy ủy quyền trước đây của ông Kèn đã hết thời hạn hiệu lực.\n' +
      '- Ông Kèn chỉ khai báo cáo bằng miệng/điện thoại → không có chứng cứ/người làm chứng xác nhận giám đốc công ty đã biết và không phản đối (phải có chứng cứ bằng văn bản hoặc chứng minh được sự chấp thuận của người có thẩm quyền).',
    reference: 'Chương 3 · Điều kiện hiệu lực về chủ thể hợp đồng',
  },
  {
    id: 'gdtmqt-vd-63',
    number: 63,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Sự khác biệt giữa Luật Thương mại 1997 (Điều 50), Luật Thương mại 2005 và BLDS 2015 (Điều 398) về các điều khoản chủ yếu của hợp đồng mua bán hàng hóa?',
    answer:
      '- Luật Thương mại 1997 (Điều 50): Quy định BẮT BUỘC hợp đồng phải có đủ 6 điều khoản chủ yếu (Tên hàng; Số lượng; Quy cách chất lượng; Giá cả; Phương thức thanh toán; Địa điểm và thời gian giao hàng) → Chỉ cần thiếu 1 trong 6 điều khoản này là hợp đồng mặc nhiên VÔ HIỆU.\n' +
      '- Luật Thương mại 2005: KHÔNG quy định danh mục điều khoản chủ yếu bắt buộc (nhưng không có nghĩa muốn viết sao cũng được mà áp dụng bổ sung theo BLDS).\n' +
      '- BLDS 2015 (Điều 398): Quy định hợp đồng "CÓ THỂ CÓ" 7 nhóm nội dung (đối tượng; số lượng, chất lượng; giá, phương thức thanh toán; thời hạn, địa điểm, phương thức thực hiện; quyền và nghĩa vụ; trách nhiệm do vi phạm; phương thức giải quyết tranh chấp) → Tính bắt buộc mềm dẻo hơn: nếu thiếu một điều khoản thì không mặc nhiên làm hợp đồng vô hiệu, hai bên có thể thỏa thuận bổ sung.',
    reference: 'Điều 50 LTM 1997 · LTM 2005 · Điều 398 BLDS 2015',
  },
  {
    id: 'gdtmqt-vd-64',
    number: 64,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Bài học từ vụ Unimex Thái Bình (bán 10.000 MT gạo CIF Algérie, thuê tàu của Samoa Network Singapore với địa chỉ C/O — Care of, mất trắng 10.000 MT gạo và hơn 300.000 USD tiền cước): Tại sao phải kiểm tra tư cách chủ thể của đối tác và cần kiểm tra những vấn đề gì?',
    answer:
      '1. Tại sao phải kiểm tra?\n' +
      '- Nếu không kiểm tra kỹ tư cách pháp lý của đối tác (đặc biệt đối tác mới, đối tác nước ngoài), doanh nghiệp rất dễ bị lừa đảo bởi các "công ty ma" (như Samoa Network chỉ dùng địa chỉ C/O — nhờ nhận giúp thư tín nên không tìm được địa chỉ thật để khiếu nại hay khởi kiện), dẫn đến hợp đồng vô hiệu và tổn thất hàng tỷ đồng.\n' +
      '- Lỗi của Unimex Thái Bình: Quá tin tưởng vào đối tác do bên thứ ba giới thiệu, không tự kiểm tra tư cách pháp lý của hãng tàu và không đọc kỹ chi tiết địa chỉ C/O trên hợp đồng.\n\n' +
      '2. Cần kiểm tra những vấn đề gì và bằng cách nào?\n' +
      '- Kiểm tra giấy tờ, tài liệu pháp lý do cơ quan có thẩm quyền nước ngoài cấp (có hợp pháp hóa lãnh sự).\n' +
      '- Kiểm tra báo cáo tài chính đã được kiểm toán.\n' +
      '- Tìm kiếm xác minh thông tin qua Thương vụ Việt Nam ở nước ngoài, cơ quan đại diện ngoại giao, Hiệp hội ngành hàng, VCCI, ngân hàng...\n' +
      '- Sử dụng các công ty cung cấp dịch vụ xác minh, môi giới thương mại chuyên nghiệp.\n' +
      '- Luôn kết hợp nhuần nhuyễn giữa tư duy KINH TẾ và tư duy PHÁP LÝ.',
    reference: 'Chương 3 · Điều khoản về chủ thể hợp đồng',
  },
  {
    id: 'gdtmqt-vd-65',
    number: 65,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tranh chấp về Tên hàng — Trường hợp 1 (Công ty Thụy Sĩ kiện Công ty Hoa Kỳ tại Tòa án New York): HĐ soạn bằng tiếng Đức ghi tên hàng "Gà tươi đông lạnh (Huhn)", chất lượng "Gà đông tươi Hoa Kỳ loại A". Chuyến 1 có gà nặng 1 kg (gà giò) lẫn gà 1,8–2 kg (gà ngâm/gà già không hợp luộc rán). Người mua Thụy Sĩ từ chối lô 2 và khởi kiện. Người bán Mỹ có vi phạm hợp đồng không?',
    answer:
      '⇒ Người bán Mỹ KHÔNG vi phạm hợp đồng (đã hoàn thành nghĩa vụ).\n' +
      '- Hợp đồng không quy định rõ mục đích sử dụng gà (để rán/luộc hay để hầm/ngâm) mà chỉ ghi chung chung từ "Huhn" và "gà loại A".\n' +
      '- Khi hợp đồng quy định tên hàng không rõ ràng, tòa án/trọng tài căn cứ vào ngôn ngữ sử dụng, tập quán thương mại và tiêu chuẩn pháp lý:\n' +
      '  + Theo tiếng Đức, từ "Huhn" bao gồm cả Brahuhn (gà giò) lẫn Supehuhn (gà ngâm/gà hầm).\n' +
      '  + Theo quy định Bộ Nông nghiệp Mỹ (C.F.R.S 70.300–70.370), "gà" bao gồm đủ các loại từ gà giò đến gà trưởng thành, gà hầm.\n' +
      '- Người bán Mỹ đã giao đúng gà loại A theo tiêu chuẩn giám định Chính phủ → Mỹ đã hoàn thành nghĩa vụ.',
    reference: 'Chương 3 · Điều khoản Tên hàng (Vụ Frigaliment / Huhn)',
  },
  {
    id: 'gdtmqt-vd-66',
    number: 66,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tranh chấp về Tên hàng — Trường hợp 2 (DN VN – DN Bangladesh ghi "Commodity: Frozen rambutan") và Trường hợp 3 (Tiền hợp đồng ghi "Tapioca Starch" nhưng hợp đồng ghi "Tapioca Powder"): Phân tích rủi ro khi soạn thảo tên hàng không chính xác?',
    answer:
      '1. Trường hợp 2 ("Commodity: Frozen rambutan"):\n' +
      '- Quy định quá chung chung, không nêu rõ chủng loại chôm chôm (chôm chôm Thái, chôm chôm nhãn...), độ chín (chín hay xanh), kích cỡ (size bao nhiêu trái/kg), quy cách đóng hộp/cấp đông.\n' +
      '→ Cả người bán lẫn người mua đều gặp khó khăn khi thực hiện và dễ tranh chấp chất lượng khi hàng tới Bangladesh.\n\n' +
      '2. Trường hợp 3 ("Tapioca Starch" vs. "Tapioca Powder"):\n' +
      '- Tapioca Starch là TINH BỘT SẮN; còn Tapioca Powder là BỘT SẮN.\n' +
      '- Tinh bột có mức độ chế biến cao hơn nhiều so với bột thường (VD: 1 kg bột lọc ra mới được 500g tinh bột) → giá trị chênh lệch rất lớn.\n' +
      '- Sai một từ trong tên hàng (hoặc tên hàng trên hợp đồng lệch với hồ sơ giám định/L/C) có thể dẫn đến giao sai hàng, chênh lệch giá lớn hoặc bị ngân hàng từ chối thanh toán.',
    reference: 'Chương 3 · Điều khoản Tên hàng (Commodity)',
  },
  {
    id: 'gdtmqt-vd-67',
    number: 67,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống Số lượng & Độ ẩm: Xuất khẩu gỗ tràm từ VN:\n' +
      '- Phương án 1: CFR Hongkong, trọng lượng thương mại, thưởng phạt theo độ ẩm, giao hàng tháng 6/1990.\n' +
      '- Phương án 2: FOB HCM, trọng lượng theo mớn nước, giao hàng tháng 01/1991.\n' +
      'Phương án nào có lợi hơn cho người bán Việt Nam?',
    answer:
      '⇒ CẢ HAI phương án đều bất lợi cho người xuất khẩu Việt Nam:\n' +
      '- Theo Phương án 1 (tháng 6 — mùa mưa ở TP.HCM): Giao theo trọng lượng thương mại có tính độ ẩm, mà tháng 6 mùa mưa độ ẩm gỗ rất cao vượt tiêu chuẩn → trọng lượng thực tế bị khấu trừ do độ ẩm và người bán có nguy cơ bị phạt theo điều khoản thưởng phạt độ ẩm.\n' +
      '- Theo Phương án 2 (tháng 1 — mùa khô ở TP.HCM): Xác định trọng lượng theo mớn nước (trọng lượng thực tế), mà vào mùa khô gỗ bị rút nước nên trọng lượng thực tế nhẹ hơn trọng lượng thương mại tiêu chuẩn → người bán cũng bị thiệt về sản lượng tính tiền.\n' +
      '- Bài học: Khi lựa chọn điều khoản xác định số lượng/trọng lượng, cần cân nhắc đồng thời đặc tính hút ẩm của sản phẩm và đặc điểm mùa vụ (mùa mưa vs. mùa khô) tại thời điểm giao hàng.',
    reference: 'Chương 3 · Điều khoản Số lượng (Trọng lượng thương mại)',
  },
  {
    id: 'gdtmqt-vd-68',
    number: 68,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Tình huống Phẩm chất: Công ty VN bán cho người mua Ba Lan 11 MT chè đen loại D và 10,5 MT chè đen loại PS, FOB Hải Phòng Incoterms 1990. HĐ ghi: "Chè phải phù hợp với tiêu chuẩn xuất khẩu: Thủy phần tối đa 9%, tro tối đa 6,5%, tạp chất tối đa 0,3%". Vinacontrol đã giám định cấp chứng thư. 6 tháng sau tại cảng Gdynia, SGS giám định phát hiện hàm lượng sắt và tro không tan trong nước quá cao nên không được nhập vào Ba Lan làm thực phẩm. Bị đơn VN cho rằng 2 tiêu chí này không ghi trong HĐ nên đã hoàn thành nghĩa vụ. Ai thắng kiện?',
    answer:
      '⇒ Công ty Việt Nam THUA KIỆN (Người mua Ba Lan thắng kiện).\n' +
      '- Trong hợp đồng có câu "Phù hợp với tiêu chuẩn xuất khẩu" → cụm từ này tự động đưa toàn bộ hệ thống tiêu chuẩn xuất khẩu đối với mặt hàng chè của Việt Nam trở thành một phần ràng buộc của hợp đồng.\n' +
      '- Khi trọng tài đối chiếu với tiêu chuẩn chè xuất khẩu của VN, 2 chỉ tiêu hàm lượng sắt và tro không tan trong nước của lô hàng không đạt chuẩn.\n' +
      '- Lập luận của phía VN rằng hàng để 6 tháng bị ảnh hưởng thời tiết bị bác bỏ vì hàm lượng sắt và tro không tan là tạp chất có sẵn trong quá trình chế biến chè, không phát sinh do thời tiết.\n' +
      '- Ngoài ra, theo Điều 32 Luật Chất lượng sản phẩm, hàng hóa: người xuất khẩu phải bảo đảm hàng hóa phù hợp với quy định của nước nhập khẩu hoặc hợp đồng.',
    reference: 'Chương 3 · Phẩm chất hàng hóa · Đ32 Luật Chất lượng SP, HH',
  },
  {
    id: 'gdtmqt-vd-69',
    number: 69,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Thế nào là Tín dụng chứng từ (L/C — Điều 2 UCP 600)? Lưu ý quan trọng về tính độc lập của L/C và vận đơn sạch (Clean B/L) trong thanh toán L/C?',
    answer:
      '1. Khái niệm (Điều 2 UCP 600, ICC):\n' +
      '- Tín dụng (L/C) là bất kỳ sự thỏa thuận nào, dù được mô tả hay đặt tên thế nào, là KHÔNG THỂ HỦY NGANG và theo đó là một sự cam kết chắc chắn của Ngân hàng phát hành để thanh toán (honour) khi xuất trình phù hợp (trả ngay khi xuất trình, cam kết trả chậm khi đáo hạn, hoặc chấp nhận hối phiếu và thanh toán khi đáo hạn).\n\n' +
      '2. Lưu ý về tính độc lập & chứng từ:\n' +
      '- L/C ĐỘC LẬP với hợp đồng mua bán: ngân hàng chỉ giao dịch trên chứng từ, không kiểm tra hàng hóa thực tế. Đôi khi hợp đồng không quy định nhưng L/C yêu cầu thì người bán bắt buộc phải đáp ứng.\n' +
      '- Tất cả thông tin trên bộ chứng từ xuất trình phải TRÙNG KHỚP TUYỆT ĐỐI với L/C và với nhau; chỉ một sai lệch nhỏ (sai tên người thụ hưởng, sai địa chỉ, sai mô tả hàng) ngân hàng có quyền từ chối thanh toán → phải kiểm tra thật kỹ L/C ngay khi nhận và yêu cầu người mua tu chỉnh nếu có lỗi.\n' +
      '- Vận đơn sạch (Clean B/L): Khi đi đường biển, vận đơn xuất trình phải là vận đơn hoàn hảo, không có ghi chú bất lợi (như hàng bị móp, ướt, hư hỏng bao bì). Nếu là vận đơn không sạch, ngân hàng sẽ từ chối thanh toán.',
    reference: 'Điều 2 UCP 600 (ICC) · Chương 3 Thanh toán quốc tế',
  },
  {
    id: 'gdtmqt-vd-70',
    number: 70,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question:
      'Điều khoản Bất khả kháng & Trọng tài: (1) Bão cấp 15 có mặc nhiên là bất khả kháng không? Cách soạn thảo điều khoản BKK? (2) Ưu, nhược điểm của Trọng tài thương mại và so sánh Trọng tài vụ việc (Ad-hoc) với Trọng tài quy chế?',
    answer:
      '1. Bất khả kháng (Force Majeure):\n' +
      '- Bão cấp 15 KHÔNG mặc nhiên là bất khả kháng! Bên gặp sự kiện phải CHỨNG MINH đủ 3 tính chất: xảy ra khách quan không lường trước được, trực tiếp ảnh hưởng đến việc thực hiện hợp đồng, và không thể khắc phục được dù đã áp dụng mọi biện pháp cần thiết.\n' +
      '- Cách soạn thảo: Nêu khái niệm/tiêu chí xác định BKK; liệt kê các sự kiện BKK; dẫn chiếu ấn phẩm ICC số 421 hoặc 650 (hoặc quy định kết hợp); nêu rõ thủ tục thông báo, cơ quan xác nhận BKK, thời hạn khắc phục và hướng xử lý nếu BKK kéo dài.\n\n' +
      '2. Trọng tài thương mại:\n' +
      '- Ưu điểm: Xét xử kín (bảo mật); xét xử một cấp và phán quyết là chung thẩm (không kháng cáo kéo dài); thủ tục nhanh gọn; trọng tài viên là chuyên gia đầu ngành.\n' +
      '- Nhược điểm: Xét xử một cấp nên khó "sửa sai" nếu có sai sót; không có thẩm quyền xét xử bên thứ ba ngoài thỏa thuận trọng tài.\n' +
      '- So sánh Trọng tài vụ việc (Ad-hoc) vs. Trọng tài quy chế:\n' +
      '  + Ad-hoc: Chỉ lập để giải quyết 1 vụ việc cụ thể xong tự giải thể, không có trụ sở cố định/quy tắc riêng. Ưu: tự định đoạt cao, nhanh, chi phí thấp. Nhược: phụ thuộc hoàn toàn thiện chí các bên, không có tổ chức giám sát.\n' +
      '  + Quy chế (nên chọn — VD: VIAC, SIAC): Tổ chức tồn tại thường xuyên, có trụ sở, điều lệ và quy tắc tố tụng riêng. Ưu: quy trình chặt chẽ, bảo đảm tranh chấp luôn được giải quyết. Nhược: chi phí cao hơn, thời gian tố tụng có thể dài hơn.',
    reference: 'ICC Pub. No. 650 · Luật Trọng tài thương mại 2010',
  },
  {
    id: 'gdtmqt-vd-71',
    number: 71,
    subject: 'GDTMQT',
    category: 'Câu hỏi vấn đáp',
    section: 'Chương 3 · Hợp đồng MBHHQT & Tranh chấp',
    question: 'Phân biệt tỷ lệ dung sai và tỷ lệ miễn trừ trong hợp đồng mua bán hàng hóa quốc tế? Khi 1 hợp đồng vừa quy định dung sai, vừa quy định miễn trừ thì người bán giao bao nhiêu và được hưởng thanh toán bao nhiêu?',
    answer:
      '- Tỷ lệ dung sai (Tolerance): Cho phép khối lượng/số lượng hàng giao thực tế dao động trong một biên độ nhất định (VD: ±5%) mà không bị coi là vi phạm hợp đồng. Tuy nhiên về thanh toán: GIAO ÍT HƠN THÌ TRỪ TIỀN, GIAO NHIỀU HƠN THÌ ĐƯỢC HƯỞNG THÊM TIỀN (tính đúng theo số lượng thực giao, giá phần dung sai theo giá hợp đồng hoặc giá thị trường tùy thỏa thuận).\n' +
      '- Tỷ lệ miễn trừ (Franchise / Exemption): Khoản hao hụt tự nhiên cho phép (VD: 1%) không tính vào việc giảm hay tăng giá trị thanh toán — nếu người bán giao thiếu nhưng vẫn nằm trong phạm vi tỷ lệ miễn trừ đó thì VẪN ĐƯỢC HƯỞNG 100% GIÁ TRỊ HỢP ĐỒNG.\n' +
      '- Khi hợp đồng quy định đồng thời cả dung sai và miễn trừ: Người bán có quyền giao tối thiểu ở mức cận dưới của dung sai và tối đa ở mức cận trên của dung sai; nếu lượng thiếu nằm trong ngưỡng miễn trừ thì không bị trừ tiền (hưởng đủ 100%), còn vượt quá ngưỡng miễn trừ (trong phạm vi dung sai) thì mới điều chỉnh thanh toán theo lượng thực giao.',
    reference: 'Chương 3 · Điều khoản Số lượng (Dung sai & Miễn trừ)',
  },
];
