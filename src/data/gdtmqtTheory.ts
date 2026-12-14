import { ChapterTheory } from '../types/theory';

export const GDTMQT_THEORY: Record<string, ChapterTheory> = {
  ch1: {
    chapterId: 'ch1',
    chapterTitle: 'Chương 1: Các Phương Thức Giao Dịch Trên Thị Trường Thế Giới',
    shortName: 'Phương thức giao dịch',
    overview:
      'Tổng hợp lý thuyết trọng tâm về giao dịch trực tiếp (quy trình 5 bước, chào hàng, hoàn giá, chấp nhận theo CISG 1980 & BLDS 2015), giao dịch qua trung gian (môi giới, đại lý theo LTM 2005) và các phương thức giao dịch đặc biệt (đối lưu, tái xuất, chuyển khẩu, gia công, đấu giá, đấu thầu, sở giao dịch hàng hóa).',
    articleRange: 'CISG 1980 (Đ.14–24), BLDS 2015 (Đ.386–397), LTM 2005, NĐ 69/2018/NĐ-CP, GATS WTO',
    sections: [
      {
        id: '1.1',
        title: '1.1. Khái quát GDTMQT & Giao dịch trực tiếp',
        summary:
          'Giao dịch trực tiếp là phương thức người mua và người bán trực tiếp đàm phán, ký kết và thực hiện hợp đồng không qua trung gian. Quy trình chuẩn gồm 5 bước: Hỏi hàng → Chào hàng → Hoàn giá → Chấp nhận → Xác nhận.',
        legalBasis: ['CISG 1980 (Đ.14–24)', 'BLDS 2015 (Đ.386–397)', 'GATS WTO (Đ.I:2)'],
        keyPoints: [
          '4 phương thức cung cấp dịch vụ theo Hiệp định GATS (WTO): Mode 1 (Cung cấp qua biên giới), Mode 2 (Tiêu dùng ngoài lãnh thổ), Mode 3 (Hiện diện thương mại), Mode 4 (Hiện diện của thể nhân).',
          'Hỏi hàng (Inquiry): Lời mời gửi chào hàng của người mua, không mang tính ràng buộc pháp lý.',
          'Chào hàng (Offer): Phân biệt Chào hàng cố định (Firm Offer — gửi cho một/một số đối tượng xác định, ghi rõ thời hạn hiệu lực, có tính ràng buộc) và Chào hàng tự do (Free Offer — gửi cho nhiều người, không ràng buộc nếu không quy định rõ, thực chất là lời mời chào hàng).',
          'Hoàn giá (Counter-offer): Sự từ chối chào hàng ban đầu kèm đề nghị mới; khi bên được chào hàng hoàn giá thì chào hàng cũ chấm dứt hiệu lực.',
          'Chấp nhận chào hàng (Acceptance): Phải vô điều kiện và chuyển tới người chào hàng trong thời hạn hiệu lực. Im lặng hoặc bất hợp tác tự thân không cấu thành chấp nhận (Đ.18.1 CISG).',
          'Xác nhận (Confirmation): Văn bản ghi nhận lại các thỏa thuận đã đạt được để tránh hiểu nhầm (xác nhận mua/bán).',
        ],
        legalComparisons: [
          {
            aspect: 'Tính đủ rõ ràng của chào hàng',
            cisg: 'Đ.14(1): Phải nêu rõ hàng hóa và ấn định hoặc quy định cách xác định số lượng và giá cả.',
            blds2015: 'Đ.386(1): Thể hiện rõ ý định giao kết và chịu sự ràng buộc; không bắt buộc định giá cụ thể ngay từ đầu.',
            ltm2005: 'Không quy định riêng; áp dụng nguyên tắc chung của BLDS 2015 và điều ước quốc tế.',
            notes: 'Đ.55 CISG cho phép xác định giá theo giá thông thường nếu hợp đồng đã giao kết hợp lệ nhưng chưa nêu giá.',
          },
          {
            aspect: 'Thời điểm hiệu lực & Rút lại chào hàng (Withdrawal)',
            cisg: 'Đ.15: Có hiệu lực khi tới nơi người được chào hàng; có thể rút lại nếu thông báo rút lại đến trước hoặc cùng lúc với chào hàng.',
            blds2015: 'Đ.388 & Đ.389: Có hiệu lực từ thời điểm do bên đề nghị ấn định hoặc khi bên được đề nghị nhận được; rút lại nếu thông báo đến trước hoặc cùng lúc.',
            ltm2005: 'Dẫn chiếu BLDS 2015.',
            notes: 'Rút lại (Withdrawal) áp dụng trước khi chào hàng phát sinh hiệu lực, kể cả với chào hàng không hủy ngang.',
          },
          {
            aspect: 'Hủy bỏ chào hàng (Revocation)',
            cisg: 'Đ.16: Có thể hủy bỏ nếu thông báo đến trước khi người được chào hàng gửi chấp nhận, trừ khi chào hàng ghi rõ không thể hủy ngang hoặc bên kia hợp lý tin là không thể hủy ngang và đã hành động.',
            blds2015: 'Đ.390: Chỉ được hủy bỏ đề nghị nếu đã nêu rõ quyền này trong đề nghị và bên được đề nghị nhận được thông báo hủy trước khi trả lời chấp nhận.',
            ltm2005: 'Dẫn chiếu BLDS 2015.',
            notes: 'BLDS 2015 bảo vệ bên nhận đề nghị chặt hơn CISG về quyền hủy bỏ chào hàng.',
          },
          {
            aspect: 'Hoàn giá & Sửa đổi nội dung chào hàng',
            cisg: 'Đ.19: Sửa đổi cơ bản (giá cả, thanh toán, phẩm chất, số lượng, địa điểm/thời hạn giao hàng, trách nhiệm, giải quyết tranh chấp) → là hoàn giá. Sửa đổi không cơ bản vẫn là chấp nhận nếu người chào hàng không phản đối ngay.',
            blds2015: 'Đ.392: Mọi sửa đổi, bổ sung điều kiện trong trả lời đều bị coi là đề nghị mới (theo nguyên tắc gương soi — Mirror Image Rule).',
            ltm2005: 'Dẫn chiếu BLDS 2015.',
            notes: 'Điểm bẫy thi phổ biến: theo Đ.19(3) CISG, hầu hết điều khoản thương mại đều bị coi là sửa đổi cơ bản.',
          },
          {
            aspect: 'Thời điểm giao kết & Chấp nhận muộn',
            cisg: 'Đ.18 & Đ.21 & Đ.23: Theo thuyết tiếp nhận (hiệu lực khi chấp nhận tới nơi). Chấp nhận muộn có hiệu lực nếu người chào hàng thông báo ngay đồng ý hoặc nếu sự chậm trễ do lỗi bưu điện/vận chuyển mà người chào hàng không phản đối ngay.',
            blds2015: 'Đ.394 & Đ.400: Giao kết tại thời điểm bên đề nghị nhận được chấp nhận. Chấp nhận đến chậm vì lý do khách quan vẫn có hiệu lực nếu bên đề nghị không phản đối ngay.',
            ltm2005: 'Dẫn chiếu BLDS 2015.',
            notes: 'Khác với hệ thống Common Law (Mailbox Rule — hiệu lực khi gửi đi).',
          },
        ],
        caseStudies: [
          {
            id: 'cs-1-1',
            title: 'Sửa đổi điều khoản thanh toán & trọng tài trong chấp nhận chào hàng',
            scenario:
              'Công ty A (Việt Nam) gửi chào hàng cố định bán 500 tấn cà phê cho Công ty B (Đức), thanh toán L/C trả ngay, giải quyết tranh chấp tại VIAC. Công ty B gửi phúc đáp chấp nhận toàn bộ nhưng sửa điều khoản thanh toán thành L/C trả chậm 60 ngày và chọn trọng tài ICC.',
            legalIssue:
              'Phúc đáp của Công ty B có cấu thành chấp nhận chào hàng hợp lệ theo CISG 1980 hay là một hoàn giá (Counter-offer)?',
            applicableLaws: ['Điều 19(1), 19(2), 19(3) CISG 1980'],
            analysis: [
              'Cả Việt Nam và Đức đều là quốc gia thành viên CISG 1980, nên CISG được áp dụng đương nhiên theo Điều 1(1)(a).',
              'Theo Điều 19(3) CISG, các yếu tố bổ sung hoặc sửa đổi liên quan đến thanh toán và giải quyết tranh chấp được coi là làm biến đổi một cách cơ bản nội dung của chào hàng.',
              'Vì đây là sửa đổi cơ bản, phúc đáp của Công ty B bị coi là từ chối chào hàng ban đầu và tạo thành một hoàn giá theo Điều 19(1) CISG.',
            ],
            resolution:
              'Hợp đồng chưa được giao kết. Công ty A có quyền chấp nhận hoặc từ chối hoàn giá của Công ty B.',
            keyTakeaway:
              'Luôn kiểm tra danh mục 7 yếu tố sửa đổi cơ bản tại Điều 19(3) CISG (giá, thanh toán, phẩm chất/số lượng, địa điểm/thời hạn giao hàng, phạm vi trách nhiệm, giải quyết tranh chấp).',
          },
          {
            id: 'cs-1-2',
            title: 'Phân biệt Rút lại (Withdrawal) và Hủy bỏ (Revocation) chào hàng cố định',
            scenario:
              'Ngày 01/03, Bên bán gửi chào hàng cố định bằng thư bảo đảm (dự kiến đến ngày 05/03), ghi rõ hiệu lực đến hết ngày 15/03. Ngày 03/03, giá thị trường tăng mạnh nên Bên bán gửi email thông báo rút lại chào hàng; Bên mua nhận được email ngay trong ngày 03/03.',
            legalIssue:
              'Bên bán có quyền rút lại chào hàng cố định đã phát hành trước khi thư bảo đảm đến tay Bên mua hay không?',
            applicableLaws: ['Điều 15(2) & Điều 16(2) CISG 1980', 'Điều 389 BLDS 2015'],
            analysis: [
              'Chào hàng cố định bằng thư chưa có hiệu lực cho tới ngày 05/03 (khi tới nơi người được chào hàng theo Điều 15(1) CISG).',
              'Thông báo rút lại bằng email đến tay Bên mua vào ngày 03/03, tức là trước thời điểm chào hàng phát sinh hiệu lực.',
              'Theo Điều 15(2) CISG (và Điều 389 BLDS 2015), ngay cả chào hàng không thể hủy ngang vẫn có thể bị rút lại nếu thông báo rút lại tới nơi trước hoặc cùng lúc với chào hàng.',
            ],
            resolution:
              'Việc rút lại chào hàng là hợp pháp; chào hàng cố định không phát sinh hiệu lực.',
            keyTakeaway:
              'Rút lại (Đ.15) xảy ra TRƯỚC khi chào hàng đến nơi; Hủy bỏ (Đ.16) xảy ra SAU khi chào hàng đã đến nơi và có hiệu lực.',
          },
        ],
      },
      {
        id: '1.2',
        title: '1.2. Giao dịch qua trung gian (Môi giới & Đại lý)',
        summary:
          'Giao dịch qua trung gian sử dụng bên thứ ba để kết nối hoặc thay mặt thực hiện mua bán hàng hóa, giúp thâm nhập thị trường mới, tiết kiệm chi phí nghiên cứu thị trường nhưng giảm quyền kiểm soát trực tiếp và phải chia sẻ lợi nhuận.',
        legalBasis: ['LTM 2005 (Đ.150–153 về Môi giới)', 'LTM 2005 (Đ.166–177 về Đại lý)', 'BLDS 2015 (Đ.134–143)'],
        keyPoints: [
          'Môi giới thương mại (Broker): Bên trung gian làm cầu nối cho các bên mua bán giao dịch với nhau; không đứng tên trên hợp đồng mua bán, không sở hữu hàng hóa, hưởng hoa hồng môi giới sau khi hợp đồng được ký kết hoặc thực hiện.',
          'Đại lý thương mại (Agent): Bên đại lý nhân danh chính mình thực hiện việc mua, bán hàng hóa cho bên giao đại lý để hưởng thù lao (theo LTM 2005) hoặc nhân danh bên ủy thác theo tập quán quốc tế.',
          'Các loại hình đại lý phổ biến theo LTM 2005: Đại lý bao tiêu (bên đại lý thực hiện việc mua, bán trọn vẹn một khối lượng hàng hóa hoặc cung ứng đầy đủ dịch vụ), Đại lý độc quyền (chỉ giao cho một đại lý tại khu vực nhất định), Tổng đại lý (tổ chức hệ thống đại lý trực thuộc).',
          'Ưu điểm của trung gian: Tận dụng mạng lưới phân phối, am hiểu pháp luật/tập quán địa phương, giảm rủi ro thâm nhập thị trường mới.',
          'Nhược điểm: Mất liên hệ trực tiếp với khách hàng cuối, phụ thuộc vào năng lực trung gian, phát sinh chi phí hoa hồng/thù lao.',
        ],
        legalComparisons: [
          {
            aspect: 'Tư cách pháp lý & Đứng tên hợp đồng',
            cisg: 'Không điều chỉnh quan hệ đại lý/môi giới (chỉ điều chỉnh hợp đồng mua bán giữa các bên).',
            blds2015: 'Đ.134–143: Người đại diện nhân danh và vì lợi ích của người được đại diện xác lập giao dịch.',
            ltm2005: 'Môi giới (Đ.150): Chỉ làm trung gian, không đứng tên HĐ mua bán. Đại lý (Đ.166): Nhân danh chính mình mua bán hàng hóa cho bên giao đại lý.',
            notes: 'Điểm khác biệt quan trọng: Đại lý theo LTM 2005 nhân danh chính mình, khác với đại diện/ủy thác.',
          },
          {
            aspect: 'Quyền sở hữu hàng hóa & Rủi ro',
            cisg: 'Chuyển giao rủi ro theo thỏa thuận/CISG Đ.66–70 giữa người bán và người mua.',
            blds2015: 'Bên được đại diện vẫn là chủ sở hữu hàng hóa cho đến khi chuyển giao cho bên thứ ba.',
            ltm2005: 'Đ.170: Bên giao đại lý là chủ sở hữu đối với hàng hóa hoặc tiền giao cho bên đại lý (trừ khi có thỏa thuận khác).',
            notes: 'Môi giới không bao giờ nắm quyền sở hữu hàng hóa; đại lý giữ hộ/bán hộ hàng hóa của bên giao đại lý.',
          },
          {
            aspect: 'Thù lao & Thời hạn quan hệ',
            cisg: 'Không quy định.',
            blds2015: 'Thù lao theo thỏa thuận đại diện hoặc ủy quyền.',
            ltm2005: 'Môi giới hưởng thù lao khi các bên được môi giới ký hợp đồng (Đ.153). Đại lý hưởng hoa hồng hoặc chênh lệch giá (Đ.171); chấm dứt phải thông báo trước ít nhất 60 ngày nếu không có thời hạn (Đ.177).',
            notes: 'Đại lý độc quyền chấm dứt đột ngột có thể phải bồi thường khoản đền bù thời gian làm đại lý.',
          },
        ],
        caseStudies: [
          {
            id: 'cs-1-3',
            title: 'Phân định trách nhiệm giữa Đại lý thương mại và Môi giới khi bên mua không thanh toán',
            scenario:
              'Doanh nghiệp X ký hợp đồng giao cho Công ty Y phân phối nông sản tại một tỉnh theo hình thức đại lý bán đúng giá hưởng hoa hồng. Công ty Y tự đứng tên ký hợp đồng bán hàng cho siêu thị Z, nhưng siêu thị Z chậm thanh toán.',
            legalIssue:
              'Công ty Y hay Doanh nghiệp X là chủ thể trực tiếp đứng tên đòi tiền siêu thị Z theo Luật Thương mại 2005?',
            applicableLaws: ['Điều 166, 170, 174, 175 Luật Thương mại 2005'],
            analysis: [
              'Theo Điều 166 LTM 2005, bên đại lý nhân danh chính mình thực hiện việc bán hàng hóa cho bên giao đại lý.',
              'Vì Công ty Y nhân danh chính mình ký hợp đồng với siêu thị Z, Công ty Y là một bên trong quan hệ hợp đồng mua bán với Z và có quyền, nghĩa vụ trực tiếp yêu cầu Z thanh toán.',
              'Đồng thời, theo Điều 170 LTM 2005, Doanh nghiệp X vẫn là chủ sở hữu hàng hóa/tiền hàng; Công ty Y có nghĩa vụ thanh toán tiền bán hàng cho X theo thỏa thuận đại lý.',
            ],
            resolution:
              'Công ty Y trực tiếp yêu cầu siêu thị Z thanh toán theo hợp đồng mua bán giữa Y và Z; nếu là môi giới (Đ.150) thì X mới trực tiếp ký hợp đồng và đòi tiền Z.',
            keyTakeaway:
              'Nhớ cặp từ khóa: Môi giới = cầu nối, không đứng tên HĐ; Đại lý (LTM 2005) = nhân danh chính mình ký HĐ, hưởng hoa hồng/chênh lệch giá.',
          },
        ],
      },
      {
        id: '1.3',
        title: '1.3. Các phương thức giao dịch đặc biệt',
        summary:
          'Bao gồm mua bán đối lưu, tái xuất & chuyển khẩu, gia công quốc tế, đấu giá quốc tế, đấu thầu quốc tế và giao dịch tại sở giao dịch hàng hóa — thường gắn với quy định quản lý ngoại thương và thủ tục hải quan riêng.',
        legalBasis: ['LTM 2005 (Đ.63–73, Đ.178–184)', 'NĐ 69/2018/NĐ-CP', 'Luật Đấu thầu'],
        keyPoints: [
          'Mua bán đối lưu (Counter-trade): Xuất khẩu gắn liền với nhập khẩu, lấy hàng đổi hàng không dùng hoặc hạn chế dùng ngoại tệ thanh toán. Gồm: Hàng đổi hàng (Barter), Bù trừ (Compensation), Mua đối lưu (Counter-purchase), Mua lại sản phẩm (Buy-back), Chuyển nợ (Switch).',
          'Tái xuất (Re-export) & Chuyển khẩu (Transit/Transshipment): Tạm nhập tái xuất là hàng nhập vào Việt Nam làm thủ tục hải quan nhập khẩu rồi xuất chính hàng đó ra nước ngoài; Chuyển khẩu là mua từ nước xuất khẩu bán cho nước nhập khẩu không làm thủ tục nhập khẩu vào Việt Nam (có thể qua cửa khẩu/kho ngoại quan hoặc đi thẳng).',
          'Gia công quốc tế (International Processing): Bên nhận gia công nhận nguyên vật liệu/máy móc từ bên đặt gia công ở nước ngoài để sản xuất ra thành phẩm giao lại và hưởng phí gia công (CMT, FOB gia công).',
          'Đấu giá quốc tế (Auction): Bán công khai tại nơi và thời điểm xác định, người trả giá cao nhất được mua (nhiều người mua cạnh tranh).',
          'Đấu thầu quốc tế (Tender/Bidding): Người mua công bố điều kiện mua hàng/dịch vụ, các nhà cung cấp nộp hồ sơ dự thầu cạnh tranh (nhiều người bán cạnh tranh).',
          'Sở giao dịch hàng hóa (Commodity Exchange): Giao dịch các mặt hàng tiêu chuẩn hóa cao (nông sản, kim loại, năng lượng) thông qua hợp đồng giao ngay (Spot), kỳ hạn (Futures/Forward) nhằm mục đích đầu cơ hoặc phòng ngừa rủi ro biến động giá (Hedging).',
        ],
        legalComparisons: [
          {
            aspect: 'Tạm nhập tái xuất vs Chuyển khẩu',
            cisg: 'CISG có thể áp dụng cho hợp đồng mua bán hàng hóa cấu thành giao dịch nếu đáp ứng Đ.1 CISG.',
            blds2015: 'Áp dụng quy định chung về hợp đồng mua bán tài sản nếu chọn luật Việt Nam.',
            ltm2005: 'Đ.29–30 LTM 2005 & Đ.13, Đ.18 NĐ 69/2018/NĐ-CP: Tạm nhập tái xuất phải làm thủ tục hải quan nhập khẩu và tái xuất, lưu tại VN không quá 60 ngày (gia hạn tối đa 2 lần, mỗi lần 30 ngày). Chuyển khẩu không làm thủ tục nhập khẩu vào VN.',
            notes: 'Kinh doanh tạm nhập tái xuất hàng có điều kiện phải có giấy phép Bộ Công Thương.',
          },
          {
            aspect: 'Gia công quốc tế',
            cisg: 'Đ.3(1) CISG: Hợp đồng cung cấp hàng hóa sẽ chế tạo vẫn coi là hợp đồng mua bán, TRỪ KHI bên đặt hàng cung cấp phần lớn nguyên vật liệu cần thiết (khi đó không thuộc phạm vi CISG).',
            blds2015: 'Đ.542–553: Hợp đồng gia công.',
            ltm2005: 'Đ.178–184 LTM 2005 & Đ.38–44 NĐ 69/2018/NĐ-CP: Quy định quyền/nghĩa vụ bên đặt và bên nhận gia công có yếu tố nước ngoài.',
            notes: 'Điểm giao thoa quan trọng: CISG loại trừ gia công thuần túy khi bên đặt gia công cấp phần lớn nguyên liệu (Đ.3.1).',
          },
          {
            aspect: 'Mua bán qua Sở giao dịch hàng hóa',
            cisg: 'Đ.2(b) CISG: Loại trừ việc bán đấu giá; Đ.2(d) loại trừ chứng khoán, nhưng hợp đồng kỳ hạn hàng hóa vẫn có thể xem xét theo bản chất giao nhận hàng.',
            blds2015: 'Không có quy định chuyên biệt cho hợp đồng kỳ hạn/quyền chọn hàng hóa.',
            ltm2005: 'Đ.63–73 LTM 2005: Giao dịch qua Sở giao dịch hàng hóa bằng hợp đồng kỳ hạn và hợp đồng quyền chọn.',
            notes: 'Mục đích chính trong TMQT là phòng vệ giá (Hedging) khóa mức giá tương lai.',
          },
        ],
        caseStudies: [
          {
            id: 'cs-1-4',
            title: 'Phân biệt Tạm nhập tái xuất và Chuyển khẩu theo NĐ 69/2018/NĐ-CP',
            scenario:
              'Công ty Việt Nam ký hợp đồng mua thiết bị điện tử từ Nhật Bản và bán lại cho đối tác tại Campuchia. Hàng được vận chuyển từ Nhật Bản vào cảng Cát Lái, đưa vào kho ngoại quan, sau đó xuất thẳng sang Campuchia mà không làm thủ tục nhập khẩu vào nội địa Việt Nam.',
            legalIssue:
              'Giao dịch trên là Tạm nhập tái xuất hay Kinh doanh chuyển khẩu?',
            applicableLaws: ['Điều 29, Điều 30 Luật Thương mại 2005', 'Điều 13, Điều 18 Nghị định 69/2018/NĐ-CP'],
            analysis: [
              'Tạm nhập tái xuất (Đ.29 LTM 2005) bắt buộc hàng hóa phải làm thủ tục hải quan nhập khẩu vào Việt Nam và sau đó làm thủ tục xuất khẩu chính hàng hóa đó ra khỏi Việt Nam.',
              'Kinh doanh chuyển khẩu (Đ.30 LTM 2005 & Đ.18 NĐ 69/2018/NĐ-CP) bao gồm hình thức hàng hóa được vận chuyển từ nước xuất khẩu đến nước nhập khẩu có đi qua cửa khẩu Việt Nam, đưa vào kho ngoại quan/khu vực trung chuyển tại cảng Việt Nam nhưng KHÔNG làm thủ tục nhập khẩu vào Việt Nam và KHÔNG làm thủ tục xuất khẩu ra khỏi Việt Nam.',
            ],
            resolution:
              'Đây là phương thức Kinh doanh chuyển khẩu qua kho ngoại quan.',
            keyTakeaway:
              'Dấu hiệu nhận biết nhanh: Có làm thủ tục hải quan nhập khẩu vào VN → Tạm nhập tái xuất; Không làm thủ tục nhập khẩu vào VN (kể cả qua kho ngoại quan) → Chuyển khẩu.',
          },
        ],
      },
    ],
  },
};

export const GDTMQT_THEORY_LIST: ChapterTheory[] = Object.values(GDTMQT_THEORY);
