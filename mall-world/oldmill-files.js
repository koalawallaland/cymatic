// The file wall at the Old Mill: seven real public records, hung as dark cards on the brick by the doors you come in by.
// Facts were checked against the linked sources (`url`, and `also` where one page doesn't cover it all) on 2026-12-26. The cards are our own design; the words are
// ours, and each links out so a player can read the page itself. Pure data and drawing-free, so node can test it.
export const CARDS = [
  { id: 'memo', date: '21 JANUARY 1975', title: 'A small work order', zhTitle: '一張小額工作單', ref: 'CIA-RDP79-00999A000300100011-9',
    excerpt: ['A small work order type contract', '(approximately $10,000) was initiated by', '[] with the permission of', 'Dr. S. Gottlieb, D/OTS. This contract', 'arranged for SRI to administer controlled', 'laboratory testing of Mr. Ingo Swann, a', 'New York City artist...'],
    body: 'From a CIA memorandum for the record, looking back at an earlier contract with Stanford Research Institute (SRI). It was written two and a half years before the mall.',
    zh: '一份中央情報局的存檔備忘錄，回顧先前與史丹佛研究所（SRI）的合約：一份約一萬美元的小合約，測試紐約藝術家英戈·斯旺。寫於商場實驗的兩年半前。', url: 'https://documents3.theblackvault.com/documents/stargate/pdfs/CIA-RDP79-00999A000300100011-9.pdf' },
  { id: 'target', date: '17 JULY 1977', title: 'The target has a name', zhTitle: '目標有名字', ref: 'CIA-RDP96-00787R000500250022-8',
    body: 'Other SRI papers on this trial only say “a shopping mall in Mountain View”. The caption on this one names the Old Mill Shopping Center.',
    zh: '史丹佛研究所的其他報告只寫「山景城的一座購物中心」。這一份的圖說寫出了名字：老磨坊購物中心。', url: 'https://documents.theblackvault.com/documents/remoteviewing/stargate/STARGATE%20%231%20173/Part0002/CIA-RDP96-00787R000500250022-8.TXT' },
  { id: 'nine', date: 'JULY 1979', title: 'Nine other places', zhTitle: '另外九個地方', ref: 'CIA-RDP96-00788R001300090001-9, TABLE 1',
    list: ['Hoover Tower', 'Baylands Nature Preserve', 'Radio telescope', 'Marina', 'Bridge toll plaza', 'Drive-in theater', 'Arts and crafts plaza', 'Catholic church', 'Swimming pool complex'],
    zhList: ['胡佛塔', '灣地自然保護區', '電波望遠鏡', '遊艇碼頭', '大橋收費站', '汽車電影院', '工藝廣場', '天主教堂', '游泳池'],
    body: 'A separate series used these as targets. SRI reported that seven of the nine descriptions were matched to the right place.', zh: '另一組實驗用了這些目標。史丹佛研究所報告說，九份描述中有七份配對正確。', url: 'https://documents.theblackvault.com/documents/remoteviewing/stargate/STARGATE%20%2313%20587/Part0002/CIA-RDP96-00788R001300090001-9.TXT' },
  { id: 'dream', date: 'FEBRUARY 1971', title: 'Two thousand senders', zhTitle: '兩千個傳送者', ref: 'KRIPPNER, HONORTON & ULLMAN, 1973',
    body: 'At Grateful Dead concerts in Port Chester, New York, the crowd was shown a picture and asked to send it to a man asleep 45 miles away, in the dream laboratory at Maimonides Medical Center in Brooklyn.',
    zh: '在紐約州切斯特港的死之華演唱會上，觀眾看著一張圖，試著把它傳給七十公里外、睡在布魯克林邁蒙尼德醫院夢境實驗室裡的一個人。', url: 'https://noetic.org/blog/dream-telepathy/' },
  { id: 'who', date: 'FEBRUARY 1976', title: 'One name on both', zhTitle: '兩份都有的名字', ref: 'CIA-RDP96-00787R000200130005-3',
    list: ['Edwin May + Charles Honorton: Ingo Swann', 'Stanley Krippner + Charles Honorton + Montague Ullman: the concerts'], zhList: ['埃德溫·梅＋查爾斯·霍諾頓：英戈·斯旺', '史丹利·克里普納＋查爾斯·霍諾頓＋蒙塔古·烏爾曼：演唱會'],
    body: 'Two different experiments from the same hospital. May joined SRI’s staff full time in June 1976.', zh: '同一家醫院的兩個不同實驗。梅在一九七六年六月全職加入史丹佛研究所。', url: 'https://documents.theblackvault.com/documents/remoteviewing/stargate/STARGATE%20%2312%20586/Part0001/CIA-RDP96-00787R000200130005-3.TXT', also: [['The concerts', '演唱會', 'https://noetic.org/blog/dream-telepathy/'], ['May on joining SRI', '梅談加入 SRI', 'https://www.cia.gov/readingroom/node/272437']] },
  { id: 'esp', date: 'NOVEMBER 1985', title: 'The question of ESP in dreams', zhTitle: '夢中超感知的問題', ref: 'CHILD, AMERICAN PSYCHOLOGIST 40(11)',
    body: 'Irvin Child of Yale argued that psychology books had misreported the Maimonides dream studies. A copy sits in the CIA’s files. A later review found weaker results after the lab closed, and the question is still disputed.',
    zh: '耶魯大學的厄文·柴爾德認為，心理學書籍錯誤描述了邁蒙尼德的夢境研究。中央情報局的檔案裡有一份影本。後來的回顧發現，實驗室關閉後的結果較弱，至今仍有爭議。', url: 'https://documents3.theblackvault.com/documents/stargate/pdfs/CIA-RDP96-00789R003100140001-2.pdf', also: [['The later review', '後來的回顧', 'https://nectar.northampton.ac.uk/id/eprint/7048/']] },
  { id: 'gifted', date: 'JANUARY 1967', title: 'Gifted and talented youth', zhTitle: '資優青少年', ref: 'ERIC ED015503',
    body: 'Stanley Krippner, who ran the dream laboratory, also wrote about gifted students, on the laboratory’s own letterhead. Its public summary is about schooling and says nothing about dreams or ESP.',
    zh: '主持夢境實驗室的史丹利·克里普納也寫過資優學生的文章，用的是實驗室的抬頭。公開摘要談的是教育，沒有提到夢或超感知。', url: 'https://files.eric.ed.gov/fulltext/ED015503.pdf', also: [['Public summary', '公開摘要', 'https://eric.ed.gov/?id=ED015503']] },
];
export const card = id => CARDS.find(c => c.id === id) || null;
// Marks a card as read. Returns 'new', 'all' (that was the last one) or null.
export function read(s, id) { if (!card(id)) return null; s.files ||= []; if (s.files.includes(id)) return null; s.files.push(id); return s.files.length === CARDS.length ? 'all' : 'new'; }
export const clean = v => Array.isArray(v) ? [...new Set(v.filter(id => card(id)))] : [];
