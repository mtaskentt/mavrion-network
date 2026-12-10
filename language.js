(()=>{
const pairs=[
["Checking MAVRION connection…","MAVRION bağlantısı sınanıyor…"],["Connection OK · main site is reachable over this network","Bağlantı başarılı · ana site bu ağ üzerinden erişilebilir"],["Connection failed · check Wi-Fi and internet access","Bağlantı kurulamadı · Wi-Fi ve internet erişimini kontrol edin"],["Internet connection lost","İnternet bağlantısı kesildi"],
["Application runtime","Uygulama bağlantısı"],["Testing connection…","Bağlantı sınanıyor…"],["Testing connection to the main site…","Ana siteye bağlantı sınanıyor…"],["Connection successful. The main site is reachable over this network.","Bağlantı başarılı. Ana site bu ağ üzerinden erişilebilir."],["Connection failed. Check Wi-Fi or internet access.","Bağlantı başarısız. Wi-Fi veya internet erişimini kontrol edin."],["Test connection again","Bağlantıyı yeniden dene"],["Standalone page","Bağımsız sayfa"],["This route is served as a direct HTML document.","Bu adres doğrudan HTML sayfası olarak sunulur."],["Safe by default","Varsayılan güvenlik"],["No private keys, recovery phrases, signatures or transactions are requested.","Özel anahtar, kurtarma kelimesi, imza veya işlem istenmez."],["Provider-independent UI","Ağ sağlayıcısından bağımsız arayüz"],["The interface remains available when third-party RPC services are offline.","Üçüncü taraf RPC servisleri kapalı olsa da arayüz açılır."],["Run local runtime check","Bağlantıyı sınayın"],["Last check:","Son kontrol:"],["← Back to MAVRION home","← MAVRION ana sayfasına dön"],["Network Command Center","Ağ Kontrol Merkezi"],["Multi-chain Web3 Toolkit","Çoklu Ağ Web3 Araç Seti"],["Digital Asset Research","Dijital Varlık Araştırması"],["Public Wallet Intelligence","Herkese Açık Cüzdan İstihbaratı"],["Blockchain Network Explorer","Blokzincir Ağ Gezgini"],["Token & Contract Risk Signals","Token ve Sözleşme Risk Sinyalleri"],["Independent Data Verification","Bağımsız Veri Doğrulama"],["A central overview for MAVRION network tools. This standalone shell loads without waiting for external RPC providers.","MAVRION ağ araçları için merkezi görünüm. Bu bağımsız sayfa, harici RPC sağlayıcılarını beklemeden açılır."],["Read-only utilities for exploring public blockchain network data.","Herkese açık blokzincir verilerini keşfetmek için salt okunur araçlar."],["A workspace for token research, market context and watchlist analysis.","Token araştırması, piyasa bilgisi ve izleme listesi analizi için çalışma alanı."],["Read-only public address and balance inspection. Never enter a recovery phrase or private key.","Herkese açık adres ve bakiyeleri salt okunur inceleyin. Kurtarma kelimesi veya özel anahtar girmeyin."],["Explore public network status and blockchain data without connecting a wallet.","Cüzdan bağlamadan herkese açık ağ durumunu ve blokzincir verilerini inceleyin."],["Review available third-party risk indicators. Missing data is not proof of safety.","Mevcut üçüncü taraf risk göstergelerini inceleyin. Eksik veri güvenlik kanıtı değildir."],["Compare public network data and preserve evidence before making claims.","İddialardan önce herkese açık ağ verilerini karşılaştırın ve kanıtları saklayın."],["INDEPENDENT DATA VERIFICATION","BAĞIMSIZ VERİ DOĞRULAMA"],["Two independent RPC providers are asked for the same chain state. PROOFLINE compares chain identity and the block hash at a shared height, then shows the evidence and response times. It does not sign transactions or move funds.","İki bağımsız RPC sağlayıcısından aynı ağ durumu istenir. PROOFLINE ağ kimliğini ve ortak blok yüksekliğindeki blok özetini karşılaştırır; kanıtları ve yanıt sürelerini gösterir. İşlem imzalamaz veya varlık taşımaz."],["NETWORK","AĞ"],["VERIFY PROVIDERS","SAĞLAYICILARI DOĞRULA"],["VERIFYING…","DOĞRULANIYOR…"],["Awaiting evidence","Kanıt bekleniyor"],["No provider comparison has been run yet.","Henüz sağlayıcı karşılaştırması yapılmadı."],["VERIFICATION RESULT","DOĞRULAMA SONUCU"],["Shared block height","Ortak blok yüksekliği"],["Block hash agreement","Blok özeti uyumu"],["Height difference","Yükseklik farkı"],["Provider A","Sağlayıcı A"],["Provider B","Sağlayıcı B"],["NOT CHECKED","KONTROL EDİLMEDİ"],["RESPONDED","YANIT VERDİ"],["FAILED","BAŞARISIZ"],["Latest block","Son blok"],["Response time","Yanıt süresi"],["Shared-height hash","Ortak yükseklikteki özet"],["How to interpret this result","Bu sonuç nasıl yorumlanmalı"],["Agreement means both providers returned the same block hash at the shared height during this check. This is evidence of provider consistency at that moment, not proof that the blockchain, either provider, a token or a smart contract is safe.","Uyum, bu kontrol sırasında iki sağlayıcının ortak blok yüksekliğinde aynı blok özetini döndürdüğü anlamına gelir. Bu, o andaki sağlayıcı tutarlılığına ilişkin kanıttır; blokzincirin, sağlayıcıların, tokenın veya akıllı sözleşmenin güvenli olduğunu kanıtlamaz."],["Disagreement means the providers returned different hashes for the same height, or an unexpected chain identity. It may indicate lag, a reorganization, provider error or a deeper issue; it is not by itself proof of an attack.","Uyuşmazlık, sağlayıcıların aynı yükseklik için farklı özetler veya beklenmeyen bir ağ kimliği döndürdüğü anlamına gelir. Gecikme, yeniden düzenleme, sağlayıcı hatası veya daha ciddi bir soruna işaret edebilir; tek başına saldırı kanıtı değildir."],["PROOFLINE requests provider comparisons through the same-origin MAVRION API. Provider rate limits and outages may still affect results. No wallet connection, private key, recovery phrase, signature or transaction is requested.","PROOFLINE, sağlayıcı karşılaştırmalarını aynı kaynaklı MAVRION API üzerinden yapar. Sağlayıcı hız sınırları ve kesintileri sonuçları yine de etkileyebilir. Cüzdan bağlantısı, özel anahtar, kurtarma kelimesi, imza veya işlem istenmez."],["EVIDENCE BEFORE CLAIMS","İDDİADAN ÖNCE KANIT"],["HOME","ANA SAYFA"],["VISION","VİZYON"],["TECHNOLOGY","TEKNOLOJİ"],["TOOLS","ARAÇLAR"],["CONTACT","İLETİŞİM"],["EXPLORE MAVRION","MAVRION'I KEŞFET"],["DISCOVER TOOLS","ARAÇLARI KEŞFET"],["OUR VISION","VİZYONUMUZ"],["MAVRION TOOLS","MAVRION ARAÇLARI"],["MAVRION ECOSYSTEM","MAVRION EKOSİSTEMİ"],["MAVRION STUDIO","MAVRION STÜDYO"],["MAVRION TOKEN","MAVRION TOKEN"],["A New Perspective on Digital Infrastructure","Dijital Altyapıya Yeni Bir Bakış"],["Technology Without Boundaries","Sınırların Ötesinde Teknoloji"],["Digital Tools for Web3","Web3 İçin Dijital Araçlar"],["Building Ideas Into Digital Experiences","Fikirleri Dijital Deneyimlere Dönüştürmek"],["An Expanding Digital Ecosystem","Genişleyen Bir Dijital Ekosistem"],["A Future Ecosystem Concept","Geleceğe Yönelik Ekosistem Vizyonu"],["Connect With MAVRION","MAVRION ile İletişime Geçin"],["Blockchain Intelligence","Blokzincir İstihbaratı"],["Digital Infrastructure","Dijital Altyapı"],["Decentralized Technology","Merkeziyetsiz Teknoloji"],["Command Center","Kontrol Merkezi"],["Wallet Tools","Cüzdan Araçları"],["Network Explorer","Ağ Gezgini"],["Risk Intelligence","Risk İstihbaratı"],["Network Command Center","Ağ Kontrol Merkezi"],["CORE · NETWORK CENTER","CORE · AĞ MERKEZİ"],["Ağları yenile","Refresh Networks"],["Ağ özeti","Network Summary"],["YANIT VEREN AĞ","RESPONDING NETWORKS"],["ORTALAMA YANIT SÜRESİ","AVERAGE RESPONSE TIME"],["SON KONTROL","LAST CHECK"],["Henüz kontrol edilmedi","Not checked yet"],["Ağ bağlantıları kontrol edilmeye hazırlanıyor.","Preparing to check network connections."],["Bağlantı kontrolü","Connection check"],["İlk tarama bekleniyor","Waiting for first scan"],["Mevcut modüllere tek noktadan erişim","Access existing modules from one place"],["Ağ blokları ve salt okunur cüzdan bakiyesi sorguları.","Network blocks and read-only wallet balance queries."],["Piyasa verileri, varlık araştırması ve izleme listesi.","Market data, asset research and watchlist."],["Desteklenen ağlarda herkese açık adres ve bakiye analizi.","Public address and balance analysis across supported networks."],["Ağların blok/checkpoint numaralarını ve RPC yanıt sürelerini inceleyin.","Review block/checkpoint numbers and RPC response times."],["Üçüncü taraf token güvenlik ve piyasa risk sinyalleri.","Third-party token security and market risk signals."],["ARACI AÇ →","OPEN TOOL →"],["TOKEN ARAŞTIRMASINI AÇ →","OPEN TOKEN RESEARCH →"],["CÜZDAN ANALİZİNİ AÇ →","OPEN WALLET ANALYSIS →"],["AĞ GEZGİNİNİ AÇ →","OPEN NETWORK EXPLORER →"],["RİSK ANALİZİNİ AÇ →","OPEN RISK ANALYSIS →"],["Ağların herkese açık RPC/API uç noktaları kontrol ediliyor…","Checking public RPC/API endpoints…"],["Kontrol ediliyor…","Checking…"],["Kontrol tamamlanamadı. Biraz sonra yeniden deneyin.","The check could not be completed. Please try again shortly."],["Ağ durumlarını görüntüleyin, blok verilerini takip edin ve halka açık cüzdan bakiyelerini sorgulayın. Bu araç işlem imzalamaz ve özel anahtar istemez.","View network status, track block data and query public wallet balances. This tool does not sign transactions or request private keys."],["Veri bekleniyor","Waiting for data"],["Checkpoint bilgisi","Checkpoint information"],["Son blok","Latest block"],["Ağ verilerini yenile","Refresh network data"],["EVM cüzdanını bağla","Connect EVM wallet"],["EVM cüzdan bakiyesi","EVM wallet balance"],["Ethereum, BNB, Polygon, Base ve Arbitrum adres bakiyelerini sorgulayın.","Query address balances on Ethereum, BNB, Polygon, Base and Arbitrum."],["EVM bakiyelerini sorgula","Query EVM balances"],["SUI cüzdan bakiyesi","SUI wallet balance"],["SUI ağındaki herkese açık cüzdan adresinizi girin.","Enter your public wallet address on the SUI network."],["SUI bakiyesini sorgula","Query SUI balance"],["TRON cüzdan bakiyesi","TRON wallet balance"],["TRON ağındaki herkese açık cüzdan adresinizi girin.","Enter your public wallet address on the TRON network."],["TRX bakiyesini sorgula","Query TRX balance"],["Güvenlik:","Security:"],["Kurtarma kelimelerinizi veya özel anahtarınızı hiçbir yere girmeyin. Bu araç yalnızca halka açık ağ verilerini ve cüzdan bakiyelerini okur. İşlem göndermez, transfer yapmaz ve cüzdanınızın kontrolünü almaz. RPC servisleri zaman zaman geçici olarak yanıt vermeyebilir.","Never enter your recovery phrase or private key. This tool only reads public network data and wallet balances. It does not submit transactions, transfer funds or take control of your wallet. RPC services may occasionally be temporarily unavailable."],["Wallet Intelligence 3.1","Cüzdan İstihbaratı 3.1"],["Multi-chain wallet analysis, automatic SUI token discovery and estimated portfolio valuation. Read-only blockchain intelligence.","Çoklu ağ cüzdan analizi, otomatik SUI token keşfi ve tahmini portföy değerlemesi. Salt okunur blokzincir istihbaratı."],["Public wallet address","Herkese açık cüzdan adresi"],["ANALYZE WALLET","CÜZDANI ANALİZ ET"],["Yalnızca herkese açık adres girin. Özel anahtar, şifre veya kurtarma kelimesi girmeyin. Bu araç hiçbir işlem imzalamaz ve cüzdanınızdan para çekmez.","Enter a public address only. Never enter a private key, password or recovery phrase. This tool does not sign transactions or withdraw funds from your wallet."],["ESTIMATED PORTFOLIO VALUE","TAHMİNİ PORTFÖY DEĞERİ"],["SUCCESSFUL NETWORKS","BAŞARILI AĞLAR"],["DETECTED TOKENS","TESPİT EDİLEN TOKENLAR"],["Network Balances","Ağ Bakiyeleri"],["Waiting","Bekleniyor"],["Token Portfolio","Token Portföyü"],["NETWORK","AĞ"],["BALANCE","BAKİYE"],["PRICE USD","FİYAT USD"],["VALUE USD","DEĞER USD"],["Data & Methodology","Veri ve Metodoloji"],["Last update: Not yet scanned","Son güncelleme: Henüz taranmadı"],["← Back to Command Center","← Kontrol Merkezine Dön"],["Risk Intelligence 3.0","Risk İstihbaratı 3.0"],["Smart contract security, proxy verification, token distribution and market intelligence.","Akıllı sözleşme güvenliği, proxy doğrulaması, token dağılımı ve piyasa istihbaratı."],["What the analysis checks","Analiz neleri kontrol eder"],["Token analysis","Token analizi"],["Blockchain","Blokzincir"],["Token contract address","Token sözleşme adresi"],["ANALYZE TOKEN","TOKENI ANALİZ ET"],["Enter a token contract address to begin.","Başlamak için bir token sözleşme adresi girin."],["Risk assessment","Risk değerlendirmesi"],["Awaiting analysis","Analiz bekleniyor"],["Contract security signals","Sözleşme güvenlik sinyalleri"],["Proxy and contract verification","Proxy ve sözleşme doğrulaması"],["Token distribution","Token dağılımı"],["Market information","Piyasa bilgileri"],["Analysis limitations","Analiz sınırlamaları"],["MAVRION Home","MAVRION Ana Sayfa"],["TOKEN INTELLIGENCE","TOKEN İSTİHBARATI"],["Digital asset research, market data and risk indicators.","Dijital varlık araştırması, piyasa verileri ve risk göstergeleri."],["↻ REFRESH DATA","↻ VERİLERİ YENİLE"],["Market data and research indicators","Piyasa verileri ve araştırma göstergeleri"],["Home","Ana Sayfa"],["Initializing market connection...","Piyasa bağlantısı başlatılıyor..."],["Auto refresh: 30 minutes","Otomatik yenileme: 30 dakika"],["Waiting...","Bekleniyor..."],["TOKEN RESEARCH","TOKEN ARAŞTIRMASI"],["Search cryptocurrencies by name or symbol.","Kripto paraları ad veya sembole göre arayın."],["SEARCH","ARA"],["Select a result to open its MAVRION research profile.","MAVRION araştırma profilini açmak için bir sonuç seçin."],["GLOBAL CRYPTO MARKET CAP","KÜRESEL KRİPTO PİYASA DEĞERİ"],["24H GLOBAL VOLUME","24 SAATLİK KÜRESEL HACİM"],["BITCOIN DOMINANCE","BITCOIN HAKİMİYETİ"],["WATCHLIST","İZLEME LİSTESİ"],["Connecting to market data provider...","Piyasa veri sağlayıcısına bağlanılıyor..."],["Data provider: CoinPaprika. Data is supplied for research and educational purposes.","Veri sağlayıcı: CoinPaprika. Veriler araştırma ve eğitim amacıyla sunulur."],["MAVRION NETWORK / INFRASTRUCTURE","MAVRION NETWORK / ALTYAPI"],["Live blockchain infrastructure monitoring. Read-only network intelligence across multiple blockchain ecosystems.","Canlı blokzincir altyapı izleme. Birden fazla blokzincir ekosisteminde salt okunur ağ istihbaratı."],["Waiting for network scan...","Ağ taraması bekleniyor..."],["REFRESH NETWORKS","AĞLARI YENİLE"],["Latest block","Son blok"],["Response time","Yanıt süresi"],["Ağ izleme nasıl çalışır?","How does network monitoring work?"],["Gösterilen ağ verileri nasıl yorumlanmalı?","How should the displayed network data be interpreted?"],["SCANNING...","TARANIYOR..."],["Checking blockchain networks...","Blokzincir ağları kontrol ediliyor..."],["ONLINE","ÇEVRİMİÇİ"],["UNAVAILABLE","KULLANILAMIYOR"],["Unavailable","Kullanılamıyor"],["Back to Dashboard","Kontrol Merkezine Dön"],["MAVRION ana sayfa","MAVRION home"],["Ana sayfa","Home"],["Dashboard","Kontrol Merkezi"],["DASHBOARD'A GİT →","GO TO DASHBOARD →"],["ARACI KEŞFET →","DISCOVER TOOL →"],["Web3 teknolojisini keşfetmek için pratik ağ ve altyapı araçları.","Practical network and infrastructure tools for exploring Web3 technology."],["Dijital varlıklar ve blokzincir token verileri hakkında bilgi edinin.","Explore digital assets and blockchain token data."],["Cüzdan adreslerini ve herkese açık blokzincir verilerini inceleyin.","Explore wallet addresses and public blockchain data."],["Farklı blokzincir ağlarının herkese açık verilerini keşfedin.","Explore public data from different blockchain networks."],["Dijital varlıklar ve blokzincir adresleri için risk göstergelerini inceleyin.","Explore risk indicators for digital assets and blockchain addresses."],["PORTABLE EVIDENCE RECEIPT","TAŞINABİLİR KANIT RAPORU"],["Keep the proof, not just the status","Yalnızca durumu değil, kanıtı da saklayın"],["Run a provider comparison to create a downloadable evidence receipt.","İndirilebilir bir kanıt raporu oluşturmak için sağlayıcı karşılaştırması yapın."],["Verified at","Doğrulama zamanı"],["SHA-256 fingerprint","SHA-256 parmak izi"],["Local receipt history","Yerel rapor geçmişi"],["DOWNLOAD JSON RECEIPT","JSON RAPORUNU İNDİR"],["Receipts are kept in this browser only. They are not uploaded to MAVRION or shared automatically.","Raporlar yalnızca bu tarayıcıda saklanır. MAVRION'a yüklenmez veya otomatik olarak paylaşılmaz."],["Evidence receipt generated. A local copy is available for download.","Kanıt raporu oluşturuldu. Yerel kopyayı indirebilirsiniz."],["Not saved","Kaydedilmedi"]];
pairs.push(...[["MAVRION NETWORK — bağımsız Web3 teknolojileri, blokzincir istihbaratı ve dijital altyapı araçları.","MAVRION NETWORK — independent Web3 technology, blockchain intelligence and digital infrastructure tools."],["MAVRION NETWORK is an independent technology initiative focused on Web3 infrastructure, blockchain intelligence and digital tools for the evolving decentralized world.","MAVRION NETWORK, gelişen merkeziyetsiz dünya için Web3 altyapısı, blokzincir istihbaratı ve dijital araçlara odaklanan bağımsız bir teknoloji girişimidir."],["Our vision is to explore the possibilities of decentralized technology and create accessible digital infrastructure tools. MAVRION aims to connect ideas, technology and digital infrastructure under one vision.","Vizyonumuz, merkeziyetsiz teknolojinin olanaklarını keşfetmek ve erişilebilir dijital altyapı araçları oluşturmaktır. MAVRION; fikirleri, teknolojiyi ve dijital altyapıyı tek bir vizyon altında bir araya getirmeyi hedefler."],["MAVRION explores blockchain networks, decentralized infrastructure, Web3 applications and digital intelligence systems. Our focus is on practical technology and tools that can make the decentralized ecosystem easier to understand.","MAVRION; blokzincir ağlarını, merkeziyetsiz altyapıyı, Web3 uygulamalarını ve dijital istihbarat sistemlerini araştırır. Odağımız, merkeziyetsiz ekosistemin anlaşılmasını kolaylaştıran pratik teknoloji ve araçlardır."],["A growing collection of independent digital tools designed to help users explore blockchain technology and the Web3 ecosystem.","Kullanıcıların blokzincir teknolojisini ve Web3 ekosistemini keşfetmesine yardımcı olmak üzere tasarlanan bağımsız dijital araçlardan oluşan, büyüyen bir koleksiyon."],["MAVRION Studio is dedicated to exploring and developing digital products, software concepts and technology solutions. Our goal is to turn useful ideas into practical digital experiences.","MAVRION Studio; dijital ürünleri, yazılım fikirlerini ve teknoloji çözümlerini araştırmaya ve geliştirmeye odaklanır. Amacımız, faydalı fikirleri pratik dijital deneyimlere dönüştürmektir."],["MAVRION is developing its vision around independent technology, digital infrastructure, blockchain intelligence and accessible Web3 tools. The ecosystem is intended to grow through research, development and practical digital products.","MAVRION; bağımsız teknoloji, dijital altyapı, blokzincir istihbaratı ve erişilebilir Web3 araçları etrafında vizyonunu geliştiriyor. Ekosistemin araştırma, geliştirme ve pratik dijital ürünlerle büyümesi hedefleniyor."],["MAVRION is exploring the possibilities of a future digital asset within its broader technology vision. No token has been officially launched, and no public token sale is active. Any future announcement will be shared through official channels.","MAVRION, daha geniş teknoloji vizyonu kapsamında gelecekteki bir dijital varlığın olanaklarını araştırıyor. Henüz resmî olarak piyasaya sürülmüş bir token veya devam eden halka açık token satışı bulunmuyor. Gelecekteki duyurular resmî kanallardan paylaşılacaktır."],["For general inquiries, collaboration opportunities and technology-related communication, contact MAVRION through the official email address below.","Genel sorular, iş birliği fırsatları ve teknoloji odaklı iletişim için MAVRION'a aşağıdaki resmî e-posta adresinden ulaşabilirsiniz."],["Desteklenen ağların herkese açık RPC servislerine erişimini tek ekrandan kontrol edin. CORE, MAVRION araçlarının merkezi kontrol katmanı olarak geliştiriliyor.","Check access to supported networks' public RPC services from one screen. CORE is being developed as the central control layer for MAVRION tools."],["Yedi ağın herkese açık RPC/API uç noktaları kontrol ediliyor…","Checking public RPC/API endpoints across seven networks…"],["ağ yanıt verdi;","networks responded;"],["ağdan yanıt alınamadı.","networks did not respond."],["MAVRION CORE; Ethereum, BNB Smart Chain, Polygon, Base, Arbitrum, Sui ve TRON ağlarının herkese açık sağlayıcılarından son blok veya checkpoint bilgisini sunucu tarafındaki API üzerinden okur. Her ağ kartında görünen yanıt süresi, API sunucusunun sağlayıcıdan yanıt alması için geçen yaklaşık süredir.","MAVRION CORE reads the latest block or checkpoint from public providers for Ethereum, BNB Smart Chain, Polygon, Base, Arbitrum, Sui and TRON through a server-side API. The response time shown on each network card is the approximate time taken by the API server to receive a response from the provider."],["Bir ağın kullanılamıyor görünmesi, blokzincirin durduğu anlamına gelmez. Genel sağlayıcılar hız sınırı uygulayabilir veya geçici kesinti yaşayabilir. Bu ekran bağımsız doğrulayıcı denetimi değil, sunucu tarafındaki API üzerinden yapılan anlık bir sağlayıcı erişimi ve veri biçimi kontrolüdür.","A network appearing unavailable does not mean the blockchain has stopped. Public providers may apply rate limits or experience temporary outages. This screen is a point-in-time provider reachability and data-shape check through a server-side API, not an independent validator audit."],["İlgili araçlar:","Related tools:"],["Ethereum, BNB Smart Chain, Polygon, Base ve Arbitrum kartlarında son blok numarası; Sui kartında son checkpoint numarası; TRON kartında son blok numarası gösterilir. Bu sayaçlar her ağın kendi protokolüne aittir. Farklı ağların blok veya checkpoint numaralarını birbirleriyle hız ya da güvenlik karşılaştırması olarak kullanmayın.","Ethereum, BNB Smart Chain, Polygon, Base and Arbitrum cards display the latest block number; Sui displays the latest checkpoint number; TRON displays the latest block number. These counters belong to each network's own protocol. Do not use block or checkpoint numbers to compare speed or security across different networks."],["Yanıt süresi, MAVRION CORE API sunucusundan genel sağlayıcıya yapılan isteğin yaklaşık tamamlanma süresidir. Bu değer kullanıcının tüm internet bağlantısını, ağın kesin finality süresini veya doğrulayıcı performansını ölçmez. Sonuçlar cihaz, konum, ağ yoğunluğu ve üçüncü taraf RPC sağlayıcısına göre değişebilir.","Response time is the approximate completion time of a request from the MAVRION CORE API server to a public provider. It does not measure the user's entire internet connection, the network's exact finality time or validator performance. Results may vary by device, location, network congestion and third-party RPC provider."],["Ağları yeniden kontrol etmek için “Refresh Networks” düğmesini kullanın. Bir sorgu başarısız olduğunda kısa süre sonra yeniden deneyin veya ilgili ağın resmi gezgininden doğrulama yapın. Bu sayfa herkese açık teknik verileri görüntüler; cüzdan bağlamaz, işlem imzalamaz ve yatırım tavsiyesi sunmaz.","Use the “Refresh Networks” button to check the networks again. If a query fails, retry shortly or verify it using the network's official explorer. This page displays public technical data; it does not connect a wallet, sign transactions or provide investment advice."],["MAVRION Token Intelligence presents provider-supplied cryptocurrency market information, including current price, market capitalization, 24-hour trading volume, circulating supply, total supply and maximum supply when reported. The watchlist also displays selected market changes over short and medium time periods.","MAVRION Token Intelligence; mevcut fiyat, piyasa değeri, 24 saatlik işlem hacmi, dolaşımdaki arz, toplam arz ve bildirildiğinde maksimum arz dahil olmak üzere sağlayıcı kaynaklı kripto para piyasası bilgilerini sunar. İzleme listesi ayrıca kısa ve orta vadeli seçili piyasa değişimlerini gösterir."],["Supply ratios and trading-volume comparisons are informational signals only. They do not measure smart-contract security, guarantee liquidity or predict future prices. Some assets may have incomplete or delayed provider data. Research profiles and market figures are supplied by CoinPaprika and may change as the provider updates its records.","Arz oranları ve işlem hacmi karşılaştırmaları yalnızca bilgilendirici göstergelerdir. Akıllı sözleşme güvenliğini ölçmez, likidite garantisi vermez ve gelecekteki fiyatları tahmin etmez. Bazı varlıkların sağlayıcı verileri eksik veya gecikmeli olabilir. Araştırma profilleri ve piyasa verileri CoinPaprika tarafından sağlanır ve sağlayıcı kayıtlarını güncelledikçe değişebilir."],["What the analysis checks","Analizin kontrol ettikleri"],["The tool combines available third-party contract signals with market and token-distribution information. Depending on network and provider coverage, checks may include honeypot indicators, source-code availability, proxy status, minting permissions, owner controls, blacklist or pause functions, liquidity, trading activity and holder information.","Araç, üçüncü taraf sözleşme sinyallerini piyasa ve token dağılımı bilgileriyle birleştirir. Ağ ve sağlayıcı kapsamına bağlı olarak honeypot göstergeleri, kaynak kodu erişilebilirliği, proxy durumu, token basım izinleri, sahip kontrolleri, kara liste veya duraklatma işlevleri, likidite, işlem etkinliği ve sahip bilgileri kontrol edilebilir."],["Not every signal is available for every token or network. A missing result is reported as unavailable, not as proof that a contract is safe or unsafe. Treat the output as an initial screening aid and verify important findings with the relevant block explorer and an independent security review.","Her token veya ağ için tüm sinyaller mevcut olmayabilir. Eksik sonuçlar, sözleşmenin güvenli ya da güvensiz olduğunun kanıtı olarak değil, kullanılamıyor şeklinde raporlanır. Çıktıyı ilk tarama aracı olarak değerlendirin; önemli bulguları ilgili blok gezgini ve bağımsız güvenlik incelemesiyle doğrulayın."],["MAVRION uses third-party data and does not replace an independent smart contract audit. Missing information is never treated as proof of safety. Risk scores are displayed only when sufficient security data is available. Holder concentration is shown only when reliable holder-level data is returned.","MAVRION üçüncü taraf verileri kullanır ve bağımsız akıllı sözleşme denetiminin yerini almaz. Eksik bilgiler hiçbir zaman güvenlik kanıtı olarak değerlendirilmez. Risk puanları yalnızca yeterli güvenlik verisi mevcut olduğunda gösterilir. Sahip yoğunluğu yalnızca güvenilir sahip düzeyi verileri döndüğünde sunulur."],["Explore related MAVRION tools:","İlgili MAVRION araçları:"],["Related tools:","İlgili araçlar:"],["placeholder:0x... EVM cüzdan adresi","placeholder:0x... EVM wallet address"],["placeholder:0x... SUI cüzdan adresi","placeholder:0x... SUI wallet address"],["placeholder:T... TRON cüzdan adresi","placeholder:T... TRON wallet address"],["placeholder:0x..., SUI veya TRON adresini girin","placeholder:Enter 0x..., SUI or TRON address"]]);
pairs.push(...[["MAVRION NETWORK — bağımsız Web3 teknolojileri, blokzincir istihbaratı ve dijital altyapı araçları.","MAVRION NETWORK — independent Web3 technology, blockchain intelligence and digital infrastructure tools."],["MAVRION CORE: desteklenen blokzincir ağlarının anlık RPC erişimini ve Web3 analiz araçlarını tek merkezden izleyin.","MAVRION CORE: monitor real-time RPC access to supported blockchain networks and Web3 analysis tools from one central hub."],["0x... EVM cüzdan adresi","0x... EVM wallet address"],["0x... SUI cüzdan adresi","0x... SUI wallet address"],["T... TRON cüzdan adresi","T... TRON wallet address"],["0x..., SUI veya TRON adresini girin","Enter 0x..., SUI or TRON address"],["Waiting for market data...","Piyasa verileri bekleniyor..."],["Loading...","Yükleniyor..."],["OPEN RESEARCH","ARAŞTIRMAYI AÇ"],["MARKET CAP","PİYASA DEĞERİ"],["24H VOLUME","24 SAATLİK HACİM"],["CIRCULATING SUPPLY","DOLAŞIMDAKİ ARZ"],["MAX SUPPLY","MAKSİMUM ARZ"],["CURRENT PRICE","GÜNCEL FİYAT"],["PRICE PERFORMANCE","FİYAT PERFORMANSI"],["SUPPLY & RISK INDICATORS","ARZ VE RİSK GÖSTERGELERİ"],["PROJECT PROFILE","PROJE PROFİLİ"],["PROJECT DESCRIPTION","PROJE AÇIKLAMASI"],["PROJECT CATEGORIES","PROJE KATEGORİLERİ"],["PROJECT LINKS","PROJE BAĞLANTILARI"],["ASSET TYPE","VARLIK TÜRÜ"],["LAUNCH DATE","ÇIKIŞ TARİHİ"],["PROOF TYPE","KONSENSÜS TÜRÜ"],["HASH ALGORITHM","HASH ALGORİTMASI"],["OPEN SOURCE","AÇIK KAYNAK"],["PROVIDER STATUS","SAĞLAYICI DURUMU"],["ALL-TIME HIGH","TÜM ZAMANLARIN EN YÜKSEĞİ"],["Not available","Mevcut değil"],["Not ranked","Sıralanmamış"],["Insufficient data","Yetersiz veri"],["Market connection active","Piyasa bağlantısı aktif"],["Updating market data...","Piyasa verileri güncelleniyor..."],["Connecting to CoinPaprika...","CoinPaprika'ya bağlanılıyor..."],["Enter at least two characters.","En az iki karakter girin."],["Searching market database...","Piyasa veri tabanında aranıyor..."],["No matching active assets found.","Eşleşen aktif varlık bulunamadı."],["Search error: ","Arama hatası: "],["Research unavailable","Araştırma verisi kullanılamıyor"],["Loading token research profile...","Token araştırma profili yükleniyor..."],["Data unavailable","Veri kullanılamıyor"],["Refresh failed. Showing last saved data.","Yenileme başarısız. Son kaydedilen veriler gösteriliyor."],["Latest block","Son blok"],["Response time","Yanıt süresi"],["WAITING","BEKLENİYOR"],["NETWORKS RESPONDING","YANIT VEREN AĞLAR"],["Network","Ağ"],["Network check","Ağ kontrolü"],["Wallet analysis","Cüzdan analizi"],["Analysis complete","Analiz tamamlandı"],["Analysis error: ","Analiz hatası: "],["Analysis failed: ","Analiz başarısız: "],["No provider data returned. Check the address or try again later.","Sağlayıcıdan veri alınamadı. Adresi kontrol edin veya daha sonra yeniden deneyin."],["The provider may be temporarily unavailable or this asset may not have a complete profile.","Sağlayıcı geçici olarak kullanılamıyor veya bu varlığın profili eksik olabilir."]]);
pairs.push(...[["MAVRION NETWORK — independent Web3 technology, blockchain intelligence and digital infrastructure tools.","MAVRION NETWORK — bağımsız Web3 teknolojileri, blokzincir istihbaratı ve dijital altyapı araçları."],["MAVRION CORE: monitor real-time RPC access to supported blockchain networks and Web3 analysis tools from one central hub.","MAVRION CORE: desteklenen blokzincir ağlarının anlık RPC erişimini ve Web3 analiz araçlarını tek merkezden izleyin."],["Refresh Networks","Ağları yenile"],["How does network monitoring work?","Ağ izleme nasıl çalışır?"],["How should the displayed network data be interpreted?","Gösterilen ağ verileri nasıl yorumlanmalı?"],["MAVRION home","MAVRION ana sayfa"],["Home","Ana sayfa"],["GO TO DASHBOARD →","DASHBOARD'A GİT →"],["DISCOVER TOOL →","ARACI KEŞFET →"],["0x... EVM wallet address","0x... EVM cüzdan adresi"],["0x... SUI wallet address","0x... SUI cüzdan adresi"],["T... TRON wallet address","T... TRON cüzdan adresi"],["Enter 0x..., SUI or TRON address","0x..., SUI veya TRON adresini girin"]]);
pairs.push(...[
["Ecosystem","EKOSİSTEM"],
["Practical network and infrastructure tools to explore Web3 technology.","Web3 teknolojisini keşfetmek için pratik ağ ve altyapı araçları."],
["Learn about digital assets and blockchain token data.","Dijital varlıklar ve blokzincir token verileri hakkında bilgi edinin."],
["Explore wallet addresses and public blockchain data.","Cüzdan adreslerini ve herkese açık blokzincir verilerini inceleyin."],
["Explore public data from different blockchain networks.","Farklı blokzincir ağlarının herkese açık verilerini keşfedin."],
["Review risk indicators for digital assets and blockchain addresses.","Dijital varlıklar ve blokzincir adresleri için risk göstergelerini inceleyin."],
["RESPONDING NETWORKS","YANIT VEREN AĞ"],
["AVERAGE RESPONSE TIME","ORTALAMA YANIT SÜRESİ"],
["Not checked yet","Henüz kontrol edilmedi"],
["Preparing to check network connections.","Ağ bağlantıları kontrol edilmeye hazırlanıyor."],
["Connection check","Bağlantı kontrolü"],
["Waiting for first scan","İlk tarama bekleniyor"],
["Access existing modules from one place","Mevcut modüllere tek noktadan erişim"],
["Network block and read-only wallet balance queries.","Ağ blokları ve salt okunur cüzdan bakiyesi sorguları."],
["OPEN TOOL →","ARACI AÇ →"],
["Market data, asset research and watchlists.","Piyasa verileri, varlık araştırması ve izleme listesi."],
["OPEN TOKEN RESEARCH →","TOKEN ARAŞTIRMASINI AÇ →"],
["Public address and balance analysis on supported networks.","Desteklenen ağlarda herkese açık adres ve bakiye analizi."],
["OPEN WALLET ANALYSIS →","CÜZDAN ANALİZİNİ AÇ →"],
["Explore block/checkpoint numbers and RPC response times across networks.","Ağların blok/checkpoint numaralarını ve RPC yanıt sürelerini inceleyin."],
["OPEN NETWORK EXPLORER →","AĞ GEZGİNİNİ AÇ →"],
["Third-party token security and market risk signals.","Üçüncü taraf token güvenlik ve piyasa risk sinyalleri."],
["OPEN RISK ANALYSIS →","RİSK ANALİZİNİ AÇ →"],
["Blockchain network status","Blokzincir ağ durumları"],
["Invalid RPC response","RPC yanıtı geçersiz"],
["Invalid SUI response","SUI yanıtı geçersiz"],
["Invalid TRON response","TRON yanıtı geçersiz"],
["Data unavailable","Veri alınamadı"],
["AVAILABLE","ERİŞİLEBİLİR"],
["View network status, track block data and query public wallet balances. This tool does not sign transactions or request private keys.","Ağ durumlarını görüntüleyin, blok verilerini takip edin ve halka açık cüzdan bakiyelerini sorgulayın. Bu araç işlem imzalamaz ve özel anahtar istemez."],
["Refresh network data","Ağ verilerini yenile"],
["Connect EVM wallet","EVM cüzdanını bağla"],
["EVM wallet balance","EVM cüzdan bakiyesi"],
["Query address balances on Ethereum, BNB, Polygon, Base and Arbitrum.","Ethereum, BNB, Polygon, Base ve Arbitrum adres bakiyelerini sorgulayın."],
["SUI wallet balance","SUI cüzdan bakiyesi"],
["Enter your public wallet address on the SUI network.","SUI ağındaki herkese açık cüzdan adresinizi girin."],
["TRON wallet balance","TRON cüzdan bakiyesi"],
["Enter your public wallet address on the TRON network.","TRON ağındaki herkese açık cüzdan adresinizi girin."],
["Security:","Güvenlik:"],
["Never enter your recovery phrase or private key anywhere. This tool only reads public blockchain data and wallet balances. It does not submit transactions, transfer funds or take control of your wallet. RPC services may occasionally be unavailable.","Kurtarma kelimelerinizi veya özel anahtarınızı hiçbir yere girmeyin. Bu araç yalnızca halka açık blokzincir verilerini ve cüzdan bakiyelerini okur. İşlem göndermez, transfer yapmaz ve cüzdanınızın kontrolünü almaz. RPC servisleri zaman zaman geçici olarak yanıt vermeyebilir."],
["Connected · latest block","Bağlandı · son blok"],
["Not connected","Bağlantı yok"],
["RPC did not respond","RPC yanıt vermedi"],
["Connected · checkpoint","Bağlandı · checkpoint"],
["SUI GraphQL data unavailable","SUI GraphQL verisi alınamadı"],
["TRON data unavailable","TRON verisi alınamadı"],
["Checking networks…","Ağlar kontrol ediliyor…"],
["No compatible EVM wallet found in this browser. Try MetaMask or the Trust Wallet browser.","Bu tarayıcıda uyumlu EVM cüzdanı bulunamadı. MetaMask veya Trust Wallet tarayıcısını deneyebilirsiniz."],
["Wallet address retrieved. Press the query button to view balances.","Cüzdan adresi alındı. Bakiyeleri görmek için sorgulama düğmesine basın."],
["Wallet connection was rejected or failed.","Cüzdan bağlantısı reddedildi veya başarısız oldu."],
["Enter a valid 0x EVM address.","Geçerli bir 0x EVM adresi girin."],
["Querying EVM balances…","EVM bakiyeleri sorgulanıyor…"],
["Query unavailable","Sorgulanamadı"],
["Enter a valid SUI address. The address must start with 0x and contain 64 hexadecimal characters.","Geçerli bir SUI adresi girin. Adres 0x ile başlamalı ve 64 hexadecimal karakter içermelidir."],
["Querying SUI balance…","SUI bakiyesi sorgulanıyor…"],
["Data source","Veri kaynağı"],
["Could not retrieve SUI balance. The service may be temporarily unavailable.","SUI bakiyesi alınamadı. Servis geçici olarak yanıt vermiyor olabilir."],
["Enter a valid TRON mainnet address. It usually starts with T and contains 34 characters.","Geçerli bir TRON ana ağ adresi girin. Adres genellikle T ile başlar ve 34 karakterdir."],
["Querying TRON balance…","TRON bakiyesi sorgulanıyor…"],
["Account not found","Hesap bulunamadı"],
["Frozen resources","Dondurulmuş kaynak"],
["Could not retrieve TRON balance. Check the address and network service.","TRON bakiyesi alınamadı. Adresi ve ağ servisini kontrol edin."],
["Only enter a public address. Do not enter a private key, password or recovery phrase. This tool never signs transactions or withdraws funds from your wallet.","Yalnızca herkese açık adres girin. Özel anahtar, şifre veya kurtarma kelimesi girmeyin. Bu araç hiçbir işlem imzalamaz ve cüzdanınızdan para çekmez."],
["An offline status does not mean the blockchain has stopped. Public RPC providers may apply rate limits, experience temporary outages or reject browser requests. This screen performs a point-in-time access check through public endpoints; it is not an independent validator audit.","Bir ağın çevrimdışı görünmesi, blokzincirin durduğu anlamına gelmez. Genel RPC sağlayıcıları hız sınırı uygulayabilir, geçici kesinti yaşayabilir veya tarayıcı isteklerini reddedebilir. Bu ekran bağımsız bir doğrulayıcı denetimi değil, herkese açık uç noktalar üzerinden yapılan anlık bir erişim kontrolüdür."],
["Ethereum, BNB Smart Chain, Polygon, Base and Arbitrum cards show the latest block number; Sui shows the latest checkpoint; TRON shows the latest block number. These counters belong to each network's own protocol. Do not compare block or checkpoint numbers across networks as a measure of speed or security.","Ethereum, BNB Smart Chain, Polygon, Base ve Arbitrum kartlarında son blok numarası; Sui kartında son checkpoint numarası; TRON kartında son blok numarası gösterilir. Bu sayaçlar her ağın kendi protokolüne aittir. Farklı ağların blok veya checkpoint numaralarını birbirleriyle hız ya da güvenlik karşılaştırması olarak kullanmayın."],
["Use the “Refresh Networks” button to check the networks again. If a query fails, retry shortly or verify through the relevant network's official explorer. This page displays public technical data only; it does not connect a wallet, sign transactions or provide investment advice.","Ağları yeniden kontrol etmek için “Refresh Networks” düğmesini kullanın. Bir sorgu başarısız olduğunda kısa süre sonra yeniden deneyin veya ilgili ağın resmi gezgininden doğrulama yapın. Bu sayfa herkese açık teknik verileri görüntüler; cüzdan bağlamaz, işlem imzalamaz ve yatırım tavsiyesi sunmaz."]
]);
pairs.push(["Could not retrieve SUI balance. The RPC service may be temporarily unavailable.","SUI bakiyesi alınamadı. RPC servisi geçici olarak yanıt vermiyor olabilir."]);
pairs.push(...[
["MAVRION | Planlar ve Erken Erişim","MAVRION | Plans & Early Access"],
["MAVRION CORE için ücretsiz kullanım, Pro ve ekip/API pilot planlarını inceleyin. Erken erişim ve kurucu müşteri programına katılın.","Explore free access, Pro and Team/API pilot plans for MAVRION CORE. Join early access and the founding customer program."],
["MAVRION · ERKEN ERİŞİM","MAVRION CORE · EARLY ACCESS"],
["Altyapı verisini","Turn infrastructure data"],
["karara dönüştürün.","into decisions."],
["MAVRION CORE; çoklu RPC sağlayıcı karşılaştırması, ağ geçmişi ve teknik olay sinyallerini tek yerde toplamayı hedefler. Geliştiriciler ve Web3 ekipleri için ölçülebilir altyapı görünürlüğü.","MAVRION CORE aims to bring multi-RPC provider comparison, network history and technical incident signals into one place. Measurable infrastructure visibility for developers and Web3 teams."],
["Planları incele","View plans"],
["Kurucu müşteri ol","Become a founding customer"],
["Şeffaflık notu: Ödeme altyapısı ve ücretli hesaplar henüz etkin değil. Aşağıdaki tutarlar pazar doğrulaması için önerilen başlangıç fiyatlarıdır; şu anda ödeme alınmaz.","Transparency: Payment infrastructure and paid accounts are not active yet. The amounts below are proposed starting prices for market validation; no payments are collected."],
["izlenen ağ ekosistemi","network ecosystems monitored"],
["çoklu kaynak karşılaştırması bulunan ağ","networks with multi-source comparison"],
["sunucu geçmişi görünümü hedefi","server history view target"],
["BASİT VE ŞEFFAF","SIMPLE AND TRANSPARENT"],
["İlk gelir modelimiz","Our first revenue model"],
["Önce küçük bir ücretli ürün doğrulayacağız. Otomatik abonelik, ödeme ve müşteri paneli ancak gerçek talep gördükten sonra etkinleştirilecek.","First we will validate a small paid product. Automated subscriptions, payments and customer accounts will only be enabled after real demand is demonstrated."],
["KEŞİF","EXPLORE"],
["sürekli","forever"],
["Herkese açık araçları denemek isteyen bireysel kullanıcılar.","Individuals who want to try public tools."],
["Temel ağ durumu sorguları","Basic network status queries"],
["Herkese açık Web3 araçları","Public Web3 tools"],
["Manuel karşılaştırma","Manual comparison"],
["Ücretsiz dene","Try for free"],
["ÖNERİLEN PİLOT","PROPOSED PILOT"],
["ay · önerilen","month · proposed"],
["Düzenli ağ takibi ve kanıt geçmişi isteyen geliştiriciler.","Developers who need recurring network monitoring and evidence history."],
["Çoklu kaynak karşılaştırması","Multi-source comparison"],
["Genişletilmiş geçmiş ve kanıt dışa aktarımı","Extended history and evidence export"],
["Olay ve gecikme sinyalleri","Incident and latency signals"],
["Pro özellikleri geliştirme aşamasında","Pro features are in development"],
["Pro erken erişim iste","Request Pro early access"],
["B2B / GELİŞTİRME","B2B / DEVELOPMENT"],
["ay · hedef fiyat","month · target price"],
["Birden fazla proje ve otomasyon ihtiyacı olan küçük ekipler.","Small teams with multiple projects and automation needs."],
["Planlanan API erişimi ve kullanım kotası","Planned API access and usage quota"],
["Birden fazla proje takibi","Multi-project monitoring"],
["Makine tarafından okunabilir raporlar","Machine-readable reports"],
["Pilot kapsamı müşteri görüşmesiyle belirlenir","Pilot scope will be defined through customer interviews"],
["Ekip pilotu görüş","Discuss a team pilot"],
["Fiyatlar ABD doları cinsinden başlangıç hipotezidir; kesin teklif, vergi, ödeme yöntemi veya hizmet seviyesi değildir. Özellikler henüz etkin değilse satılmış gibi sunulmaz.","Prices are initial hypotheses in US dollars, not a final offer, tax treatment, payment method or service level. Features that are not active are not represented as already available."],
["İLK MÜŞTERİLERLE BİRLİKTE","WITH OUR FIRST CUSTOMERS"],
["Kurucu müşteri programı","Founding customer program"],
["İlk 5 teknik kullanıcıyla doğrudan görüşüp en çok para ve zaman kaybettiren altyapı problemini belirlemek istiyoruz. Pilot kapsamı, ihtiyaç ve ödeme isteği netleşmeden tahsilat yapılmayacak.","We want to speak directly with our first five technical users to identify the infrastructure problem that costs them the most time and money. No payment will be collected before pilot scope, need and willingness to pay are clear."],
["Görüşme talep et","Request a conversation"],
["Önemli sorular","Important questions"],
["Şu anda ödeme yapabilir miyim?","Can I pay right now?"],
["Hayır. Ücretli hesap, abonelik ve ödeme altyapısı henüz etkin değil. Bu sayfa fiyat ve müşteri talebini doğrulamak içindir.","No. Paid accounts, subscriptions and payment infrastructure are not active yet. This page is for validating pricing and customer demand."],
["CORE Pro bugün tüm bu özellikleri sunuyor mu?","Does CORE Pro offer all these features today?"],
["Hayır. Mevcut prototipte bazı ağ karşılaştırmaları, sunucu geçmişi ve teknik sinyaller bulunuyor. Pro planında listelenen genişletilmiş özellikler geliştirme hedefidir.","No. The current prototype includes some network comparisons, server history and technical signals. The extended features listed in the Pro plan are development targets."],
["Bu gerçekten pasif gelir olur mu?","Can this really become passive income?"],
["Abonelik modeli düzenli gelir potansiyeli taşır; ancak müşteri edinme, destek, altyapı maliyeti ve ürün bakımı gerektirir. Gelir veya kârlılık garantisi yoktur.","A subscription model has recurring revenue potential, but it requires customer acquisition, support, infrastructure costs and product maintenance. There is no guarantee of revenue or profitability."],
["İletişim","Contact"]
]);
pairs.push(...[
["MAVRION CORE · ERKEN ERİŞİM","MAVRION CORE · EARLY ACCESS"],
["MAVRION BUSINESS","MAVRION İŞ MODELİ"],
["Teknolojiyi sürdürülebilir gelire dönüştürmek","Turning technology into sustainable revenue"],
["MAVRION CORE için ücretsiz kullanım, Pro abonelik ve ekip/API pilot modelini hazırlıyoruz. Ücretli erişim henüz açık değil; önce gerçek müşteri ihtiyacını ve fiyat talebini doğruluyoruz.","We are preparing free access, a Pro subscription and a Team/API pilot model for MAVRION CORE. Paid access is not open yet; first we are validating real customer needs and pricing demand."],
["GELİR MODELİ","REVENUE MODEL"],
["PLANLARI VE ERKEN ERİŞİMİ GÖR","VIEW PLANS AND EARLY ACCESS"]
]);
pairs.push(...[
["INDEPENDENT WEB3 TECHNOLOGY","BAĞIMSIZ WEB3 TEKNOLOJİSİ"],
["MAVRION CORE / CONTROL LAYER","MAVRION CORE / KONTROL KATMANI"],
["Network Center","Ağ Merkezi"],
["MAVRION Intelligence & Tools","MAVRION İSTİHBARAT VE ARAÇLARI"],
["Technology Focus","Teknoloji Odağı"],
["Independent Vision","Bağımsız Vizyon"],
["Continuous Development","Sürekli Gelişim"],
["Official Contact","Resmî İletişim"],
["MAVRION Digital Asset Vision","MAVRION Dijital Varlık Vizyonu"],
["Research & Development","Araştırma ve Geliştirme"],
["Product Development","Ürün Geliştirme"],
["Digital Innovation","Dijital İnovasyon"],
["Token Intelligence","Token İstihbaratı"],
["Wallet Intelligence","Cüzdan İstihbaratı"],
["Web3 Toolkit","Web3 Araç Seti"],
["Network Explorer","Ağ Gezgini"],
["Risk Intelligence","Risk İstihbaratı"],
["INDEPENDENT WEB3 TECHNOLOGY","BAĞIMSIZ WEB3 TEKNOLOJİSİ"]
]);

pairs.push(...[
["Access MAVRION tools and the digital infrastructure center from one place.","MAVRION araçlarına ve dijital altyapı merkezine tek noktadan erişin."],
["Explore public network data across different blockchain ecosystems.","Farklı blokzincir ağlarının herkese açık verilerini keşfedin."],
["Learn about digital assets and blockchain token data.","Dijital varlıklar ve blokzincir token verileri hakkında bilgi edinin."],
["Review risk indicators for digital assets and blockchain addresses.","Dijital varlıklar ve blokzincir adresleri için risk göstergelerini inceleyin."],
["Turn technology into sustainable revenue","Teknolojiyi sürdürülebilir gelire dönüştürmek"],
["We are preparing free access, a Pro subscription and a Team/API pilot model for MAVRION CORE. Paid access is not open yet; first we are validating real customer needs and pricing demand.","MAVRION CORE için ücretsiz kullanım, Pro abonelik ve ekip/API pilot modelini hazırlıyoruz. Ücretli erişim henüz açık değil; önce gerçek müşteri ihtiyacını ve fiyat talebini doğruluyoruz."],
["VIEW PLANS AND EARLY ACCESS","PLANLARI VE ERKEN ERİŞİMİ GÖR"],
["Explore MAVRION tools and independent Web3 infrastructure.","MAVRION araçlarını ve bağımsız Web3 altyapısını keşfedin."],
["View public blockchain network data and RPC response times.","Blokzincir ağlarının herkese açık verilerini ve RPC yanıt sürelerini görüntüleyin."],
["Network scan is waiting...","Ağ taraması bekleniyor..."],
["REFRESH NETWORKS","AĞLARI YENİLE"],
["RETURN TO COMMAND CENTER","Kontrol Merkezine Dön"],
["Review the displayed network data","Gösterilen ağ verileri nasıl yorumlanmalı?"],
["Use the Refresh Networks button to check the networks again. If a request fails, try again shortly or verify it with the relevant network's official explorer. This page displays public technical data; it does not connect a wallet, sign transactions or provide investment advice.","Ağları yeniden kontrol etmek için “Refresh Networks” düğmesini kullanın. Bir sorgu başarısız olduğunda kısa süre sonra yeniden deneyin veya ilgili ağın resmi gezgininden doğrulama yapın. Bu sayfa herkese açık teknik verileri görüntüler; cüzdan bağlamaz, işlem imzalamaz ve yatırım tavsiyesi sunmaz."],
["View network status, track block data and query public wallet balances. This tool does not sign transactions or request private keys.","Ağ durumlarını görüntüleyin, blok verilerini takip edin ve halka açık cüzdan bakiyelerini sorgulayın. Bu araç işlem imzalamaz ve özel anahtar istemez."],
["Explore network data","Ağ verilerini keşfedin"],
["OPEN TOOL","ARACI AÇ"],
["OPEN TOKEN RESEARCH","TOKEN ARAŞTIRMASINI AÇ"],
["OPEN WALLET ANALYSIS","CÜZDAN ANALİZİNİ AÇ"],
["OPEN NETWORK EXPLORER","AĞ GEZGİNİNİ AÇ"],
["OPEN RISK ANALYSIS","RİSK ANALİZİNİ AÇ"]
]);
function isTurkishText(value){
 return /[çğıöşüÇĞİÖŞÜ]/.test(value) ||
  /\b(?:ANA|SAYFA|KONTROL|MERKEZ|ARAÇ|YENİLE|CÜZDAN|BAKİYE|AĞ|AĞLAR|GÖSTER|İNCELE|İZLE|GİR|GİRİN|BAĞLAN|BAĞLANTI|BEKLEN|VERİ|İŞLEM|GÜVENLİK|BLOKZİNCİR|DESTEKLENEN|HERKESE|SORGULA|DURUM|TARAMA|ANALİZ|ARAŞTIRMA|İLETİŞİM|VİZYON|TEKNOLOJİ|EKOSİSTEM|RİSK|PİYASA|YÜKLENİYOR|MEVCUT|HENÜZ|YANIT|ORTALAMA|HATA|KAYNAK|HESAP|BAĞLANDI|YETERSİZ|GEÇERSİZ)\b/i.test(value);
}
function translationKey(value){return String(value).trim().toLocaleLowerCase('tr-TR');}
pairs.push(...[
["Page not found","Sayfa bulunamadı"],
["This path isn't part of the MAVRION network. The page may have moved or the address may be incorrect.","Bu adres MAVRION ağında bulunamadı. Sayfa taşınmış veya adres hatalı olabilir."],
["RETURN TO MAVRION","MAVRION ANA SAYFAYA DÖN"]
]);
const enToTr=new Map(),trToEn=new Map();
function addTranslation(english,turkish){
 const enKey=translationKey(english),trKey=translationKey(turkish);
 if(!enToTr.has(enKey))enToTr.set(enKey,turkish);
 if(!trToEn.has(trKey))trToEn.set(trKey,english);
}
pairs.forEach(([a,b])=>{
 if(a===b)return;
 const aTurkish=isTurkishText(a),bTurkish=isTurkishText(b);
 if(aTurkish&&!bTurkish)addTranslation(b,a);
 else if(!aTurkish&&bTurkish)addTranslation(a,b);
 else addTranslation(a,b);
});
const dict=lang=>lang==='tr'?enToTr:trToEn;
function translateNode(node,lang){
 if(node.nodeType!==3)return;
 const raw=node.nodeValue,trim=raw.trim();
 if(!trim)return;
 const v=dict(lang).get(translationKey(trim));
 if(v!==undefined)node.nodeValue=raw.replace(trim,v);
}
function attrs(root,lang){
 const d=dict(lang);
 root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>
  ['placeholder','aria-label','title'].forEach(a=>{
   const v=el.getAttribute(a),translated=v&&d.get(translationKey(v));
   if(translated!==undefined)el.setAttribute(a,translated);
  })
 );
 const m=document.querySelector('meta[name="description"]');
 if(m){
  const translated=d.get(translationKey(m.content));
  if(translated!==undefined)m.content=translated;
 }
}
function apply(lang){if(lang!=='tr')lang='en';document.documentElement.lang=lang;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())translateNode(n,lang);attrs(document,lang);try{localStorage.setItem('mavrion-language',lang)}catch(e){}const sw=document.getElementById('mavrion-language-switch');if(sw)sw.querySelectorAll('button').forEach(b=>{const active=b.dataset.lang===lang;b.setAttribute('aria-pressed',String(active));b.classList.toggle('active',active);});}
function init(){let saved='en';try{saved=localStorage.getItem('mavrion-language')||'en'}catch(e){}const sw=document.createElement('div');sw.id='mavrion-language-switch';sw.className='mavrion-language-switch';sw.setAttribute('aria-label','Language selector');const en=document.createElement('button');en.type='button';en.dataset.lang='en';en.setAttribute('aria-label','English');en.textContent='EN';const tr=document.createElement('button');tr.type='button';tr.dataset.lang='tr';tr.setAttribute('aria-label','Türkçe');tr.textContent='TR';sw.append(en,tr);sw.addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(b)apply(b.dataset.lang)});document.body.appendChild(sw);apply(saved==='tr'?'tr':'en');const obs=new MutationObserver(records=>{const lang=document.documentElement.lang;for(const r of records){if(r.type==='characterData')translateNode(r.target,lang);for(const a of r.addedNodes){if(a.nodeType===3)translateNode(a,lang);else if(a.nodeType===1){const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())translateNode(n,lang);attrs(a,lang);}}}});obs.observe(document.body,{subtree:true,childList:true,characterData:true});}


pairs.push(...[
["BEKLENİYOR","WAITING"],
["ERİŞİLEBİLİR","AVAILABLE"],
["YANIT YOK","NO RESPONSE"],
["Son blok / checkpoint","Latest block / checkpoint"],
["Yanıt süresi","Response time"],
["Veri alınamadı","Data unavailable"],
["Kontrol ediliyor…","Checking…"],
["MAVRION CORE üzerinden ağ durumları kontrol ediliyor…","Checking network status through MAVRION CORE…"],
["ağ yanıt verdi;","networks responded;"],
["ağdan geçerli yanıt alınamadı.","networks did not return a valid response."],
["Kontrol tamamlanamadı. Biraz sonra yeniden deneyin.","The check could not be completed. Please try again shortly."],
["Ağları yenile","Refresh networks"],
["Ağ taraması bekleniyor...","Network scan is waiting..."],
["Ağ taraması bekleniyor…","Network scan is waiting…"],
["Ağları yeniden kontrol etmek için “Refresh Networks” düğmesini kullanın.","Use the Refresh Networks button to check the networks again."],
["İki kaynak karşılaştırması bekleniyor...","Waiting for two-source comparison..."],
["Son taramalarda eşik aşan yerel bir sinyal yok.","No local signal exceeded the threshold in recent scans."],
["Henüz kayıtlı tarama yok.","No scans have been saved yet."],
["ağ yanıt verdi","networks responded"],
["Tarih bilinmiyor","Date unknown"],
["kayıt","records"],
["Saat uyuşmazlığı","Clock skew"],
["Yetersiz veri","Insufficient data"],
["örnek","samples"],
["erişilebilirlik","availability"],
["Bu zaman aralığında sunucuya kaydedilmiş gözlem bulunmuyor.","No server-recorded observations exist for this time range."],
["Sunucu geçmişi yükleniyor...","Loading server history..."],
["Sunucu geçmişine ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.","Server history is unavailable. Check your connection and try again."],
["Sunucu geçmişi yanıtı doğrulanamadı; veriler gösterilmedi.","Server history response could not be verified; data was not displayed."],
["Kaynakların blok yüksekliği uyumu; konsensüs, kesinleşme veya ağ güvenliği kanıtı değildir.","Agreement in block heights between providers is not proof of consensus, finality or network security."],
["Kaynak karşılaştırması doğrulanamadı.","Provider comparison could not be verified."],
["İki RPC kaynağı karşılaştırılıyor...","Comparing two RPC sources..."],
["TARAMA TAMAMLANDI","SCAN COMPLETE"],
["Blokzincir ağları kontrol ediliyor...","Checking blockchain networks..."],
["Tarama tamamlanamadı. Lütfen yeniden deneyin.","The scan could not be completed. Please try again."],
["AĞLARI YENİLE","REFRESH NETWORKS"],
["Kontrol ediliyor...","Checking..."],
["Son güncelleme","Last update"],
["Bağlantı sorunu · kayıtlı veriler korunuyor","Connection issue · saved data is protected"],
["Kayıtlı piyasa verileri yükleniyor","Loading saved market data"],
["Ağ bağlantısı etkin","Network connection active"],
["ANALİZ EDİLİYOR...","ANALYZING..."],
["ANALİZ ET","ANALYZE"],
["Adres biçimi tanınmadı. Adresi kontrol edin.","Address format not recognized. Check the address."],
["Bu adres türü için kontrol edilmedi","Not checked for this address type"],
["Uygulanamaz","Not applicable"],
["Bakiyeler okunuyor...","Reading balances..."],
["Halka açık ağ verisi okunuyor","Reading public network data"],
["Desteklenen varlıklar taranıyor...","Scanning supported assets..."],
["Analiz hatası: ","Analysis error: "],
["Güncelleme bekleniyor","Waiting for update"],
["VERİLER GÜNCELLENİYOR...","UPDATING DATA..."],
["Token güvenlik ve piyasa verileri alınıyor...","Retrieving token security and market data..."],
["Veri kapsamı: ","Data coverage: "],
["güvenlik puanı değildir","not a security score"]
]);

// Re-index translations added by later modules before the language switch initializes.
// The original map build occurs earlier in this file; without this pass, late entries
// silently remain unavailable to both English and Turkish users.
pairs.forEach(([a,b])=>{
 if(a===b)return;
 const aTurkish=isTurkishText(a),bTurkish=isTurkishText(b);
 if(aTurkish&&!bTurkish)addTranslation(b,a);
 else if(!aTurkish&&bTurkish)addTranslation(a,b);
 else addTranslation(a,b);
});

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
