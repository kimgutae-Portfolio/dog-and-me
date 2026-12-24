import assert from "node:assert/strict";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("serves the English video plan and English account entry points", async () => {
  const landing = await render("/en");
  assert.equal(landing.status, 200);
  const landingHtml = await landing.text();
  assert.match(landingHtml, /<div lang="en"/);
  assert.match(landingHtml, /A moving storybook starring your dog/);
  assert.match(landingHtml.replaceAll("<!-- -->", ""), /¥4,980 JPY/);
  assert.match(landingHtml, /href="\/en\/start\?plan=video-only"/);

  const start = await render("/en/start?plan=video-only");
  assert.equal(start.status, 200);
  const startHtml = await start.text();
  assert.match(startHtml, /Continue to free sign-up/);
  assert.match(startHtml, /4,980/);

  const signup = await render("/en/auth?mode=signup&next=%2Fen%2Fstory%3Fplan%3Dvideo-only");
  assert.equal(signup.status, 200);
  assert.match(await signup.text(), /Getting your story ready|Loading your account/);
});

test("server-renders the Japanese landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ja">/i);
  assert.match(html, /愛犬の写真が、<br\s*\/?>水彩アニメに。/);
  assert.match(html, /WAN MEMORY/);
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/www\.wanmemory\.com\/"/,
  );
  assert.match(html, /愛犬の動く絵本と専用ホームページ制作/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /"@type":"Service"/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(
    html,
    /<link rel="icon" href="https:\/\/www\.wanmemory\.com\/icon\.svg/,
  );
  const jsonLdMatch = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(jsonLdMatch, "JSON-LD should be present");
  const structuredData = JSON.parse(jsonLdMatch[1]);
  assert.deepEqual(
    structuredData.map((entry) => entry["@type"]),
    ["WebSite", "Organization", "Service", "FAQPage"],
  );
  const offers = structuredData.find((entry) => entry["@type"] === "Service").offers;
  assert.deepEqual(offers.map(({ name, price }) => [name, price]), [
    ["動画プラン", 4980], ["絵本＋ホームページプラン", 12800],
  ]);
  for (const offer of offers) {
    assert.equal(offer.priceCurrency, "JPY");
    assert.equal(offer.availability, "https://schema.org/InStock");
  }
  assert.equal(structuredData.at(-1).mainEntity.length, 13);
  assert.deepEqual(
    structuredData.find((entry) => entry["@type"] === "Organization").sameAs,
    ["https://www.instagram.com/wanmemory.official/"],
  );
  assert.match(html, /href="https:\/\/www\.instagram\.com\/wanmemory\.official\/"/);
  assert.doesNotMatch(html, /現在、正式公開に向けて準備中です/);
  assert.match(html, /制作室を見る/);
  assert.match(html, /スマホに保存できる約40秒の動画をつくります/);
  assert.match(html, /モカの完成動画を見る（39秒・音声あり）/);
  assert.match(html, /水彩アニメの制作例/);
  assert.match(html, /写真と比べる/);
  assert.match(html, /しぐさや背景に動きを加えます/);
  assert.match(html, /動画を見る/);
  assert.match(html, /モカの完成サイトを見る/);
  assert.doesNotMatch(html, /storybook-film-frame/);
  assert.match(html, /専用ホームページ/);
  assert.match(html, /水彩・ガッシュの絵本ページ5枚を納品/);
  assert.match(html, /写真アルバム/);
  assert.match(html, /ミニキャラクター/);
  assert.match(html, /id="sample-film"/);
  assert.match(html, /id="story-preview"/);
  assert.match(html, /id="gifts"/);
  assert.match(html, /贈り物の相談をする/);
  assert.match(html, /ご両親へ/);
  assert.match(html, /パートナーへ/);
  assert.match(html, /離れて暮らす家族へ/);
  for (const plan of ["video-only", "memory-film"]) {
    assert.ok(html.includes(`href="/start?plan=${plan}"`));
  }
  assert.match(html, /一冊分の絵本ページを新しく描きます/);
  assert.match(html, /水彩・ガッシュ/);
  assert.match(html, /家族でひらける/);
  assert.match(html, /特典のLINEスタンプ8種類を見る/);
  assert.doesNotMatch(html, /オープン記念に/);
  assert.match(html, /制作料金/);
  assert.match(html, /line-stickers-preview-v2\.png/);
  assert.doesNotMatch(html, /YOU SHARE THE MEMORIES|TWO STORY DIRECTIONS/);
  assert.match(html, /ホームページ付きプラン/);
  assert.match(html, /専用ものがたりサイト/);
  assert.match(html, /公開期限・月額料金なし/);
  assert.match(html, /月額料金なし/);
  assert.match(html, /専用URLからいつでも見返せます/);
  assert.match(html, /専用ものがたりサイトは、いつまで見られますか/);
  assert.match(html, /home-preview\.mp4/);
  assert.match(html, /物語案の確認まで無料/);
  assert.match(html, /通常3〜5日が目安/);
  const sections = ["sample-film", "works", "gifts", "story-preview", "plans"];
  const positions = sections.map(id => html.indexOf(`id="${id}"`));
  assert.ok(positions.every((pos, i) => pos >= 0 && (!i || pos > positions[i-1])));
  assert.doesNotMatch(html, /NOT A RE-CREATION, A NEW STORY/);
  assert.doesNotMatch(
    html,
    /家族共有URL|家族へ共有する|ご家族にはログイン不要/,
  );
  assert.match(html, /href="\/film\/moka-demo"/);
  assert.match(html, /完成後も写真を追加/);
  assert.match(html, /ご家族にはURLを送るだけで共有できます/);
  assert.doesNotMatch(html, /home-line-contact|lin\.ee\/9ejBIax|LINEで相談する/);
  assert.match(html, /class="final-cta"/);
  assert.match(html, /動く絵本/);
  assert.doesNotMatch(html, /初期(?:<!-- -->)?20(?:<!-- -->)?組/);
  assert.match(html, /12,800/);
  assert.doesNotMatch(html, /14,800|16,800|19,800/);
  assert.match(html, /STORYBOOK MOVIE/);
  assert.match(html, /STORYBOOK \+ WEBSITE/);
  assert.match(html, /4,980/);
  assert.doesNotMatch(html, />ONE STORYBOOK PLAN</);
  assert.doesNotMatch(html, /通常価格/);
  assert.match(html, /税込/);
  assert.doesNotMatch(html, /モニター価格とは何ですか/);
  assert.match(html, /人が写っている写真も送れますか/);
  assert.match(html, /完成イラストでは人物をすべて除き/);
  assert.match(html, /物語案2案/);
  assert.match(html, /うちの子LINEスタンプ8種類/);
  assert.doesNotMatch(html, /5つの物語を各5秒で制作/);
  assert.match(html, /5つの思い出を、約40秒の動く絵本に/);
  assert.match(html, /0:39/);
  assert.doesNotMatch(html, /メインエピソードを選ぶ工程はありません/);
  assert.match(html, /送った写真は変更できますか/);
  assert.match(html, /担当者が個別に変更を許可すると/);
  assert.match(html, /うちの子のアルバム/);
  assert.doesNotMatch(
    html,
    /虹の橋|メモリアル|Gentle memorial|先に旅立|空へ続く/,
  );
  assert.match(html, /約40秒のMP4・BGM・物語字幕/);
  assert.doesNotMatch(html, /少し先で、待っているね|ナレーション・字幕/);
  assert.match(html, /5つの場面に音楽と字幕を添えて/);
  assert.doesNotMatch(html, /メモリーショート/);
  assert.doesNotMatch(html, /MEMORIAL SIGNATURE|49,800/);
  assert.doesNotMatch(
    html,
    /codex-preview|react-loading-skeleton|Your site is taking shape/,
  );
});

test("serves crawl controls and an absolute public sitemap", async () => {
  const [robotsResponse, sitemapResponse] = await Promise.all([
    render("/robots.txt"),
    render("/sitemap.xml"),
  ]);
  assert.equal(robotsResponse.status, 200);
  assert.match(
    robotsResponse.headers.get("content-type") ?? "",
    /^text\/plain\b/i,
  );
  const robots = await robotsResponse.text();
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Sitemap: http:\/\/localhost\/sitemap\.xml/);

  assert.equal(sitemapResponse.status, 200);
  assert.match(
    sitemapResponse.headers.get("content-type") ?? "",
    /^application\/xml\b/i,
  );
  const sitemap = await sitemapResponse.text();
  assert.match(sitemap, /<loc>http:\/\/localhost<\/loc>/);
  assert.match(sitemap, /<loc>http:\/\/localhost\/film\/moka-demo<\/loc>/);
  for (const path of ["contact", "terms", "privacy", "legal"]) {
    assert.match(
      sitemap,
      new RegExp(`<loc>http:\\/\\/localhost\\/${path}<\\/loc>`),
    );
  }
  for (const path of [
    "aiken-omoide-douga",
    "pet-loss-aiken-omoide",
    "pet-loss-inu-ihin",
    "aiken-shashin-douga",
    "aiken-shashin-seiri",
    "uchinoko-kinenbi-douga",
    "dog-photo-guide",
  ]) {
    assert.match(
      sitemap,
      new RegExp(`<loc>http:\\/\\/localhost\\/${path}<\\/loc>`),
    );
  }
  assert.doesNotMatch(sitemap, /\/auth|\/story|\/studio|\/admin/);
});

test("publishes and links the Japanese dog growth record guide", async () => {
  const article = await render("/dog-growth-record");
  assert.equal(article.status, 200);
  const html = (await article.text()).replaceAll("<!-- -->", "");
  const canonical = "https://www.wanmemory.com/dog-growth-record";
  assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
  assert.match(html, /愛犬の成長記録の残し方/);
  assert.match(html, /成長記録メモの例/);
  assert.match(html, /¥4,980/);
  assert.match(html, /href="\/start\?plan=video-only"/);

  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jsonLd);
  const posting = JSON.parse(jsonLd[1]).find((entry) => entry["@type"] === "BlogPosting");
  assert.equal(posting.mainEntityOfPage["@id"], `${canonical}#webpage`);
  assert.equal(posting.inLanguage, "ja-JP");

  const guides = await render("/guides");
  assert.match(await guides.text(), /href="\/dog-growth-record"/);
  const sitemap = await render("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(await sitemap.text(), /<loc>http:\/\/localhost\/dog-growth-record<\/loc>/);
});

test("keeps the pet loss belongings article discoverable and free of sales prompts", async () => {
  const path = "/pet-loss-inu-ihin";
  const response = await render(path);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes(`rel="canonical" href="https://www.wanmemory.com${path}"`));
  assert.match(html, /愛犬の遺品整理はいつから/);
  assert.match(html, /家族と、片づけたい時期が違ったら/);
  assert.match(html, /"@type":"Article"/);
  assert.doesNotMatch(html, /href="\/(?:start|studio|auth|film|#plans)|申し込み|4,980|12,800|moving-storybook-service|<video|<form|noindex/);
  for (const source of ["/guides", "/pet-loss-aiken-omoide"]) {
    assert.ok((await (await render(source)).text()).includes(`href="${path}"`));
  }
});

test("renders focused Japanese SEO guide pages", async () => {
  const expected = new Map([
    [
      "/pet-loss-aiken-omoide",
      ["悲しみの中で、愛犬との思い出を残す", "ペットロスと愛犬の思い出の残し方"],
    ],
    [
      "/aiken-omoide-douga",
      ["愛犬の思い出を残す、わが家に合う方法。", "愛犬の思い出を残す方法"],
    ],
    [
      "/aiken-shashin-douga",
      ["愛犬の写真で動画を作成するには？", "愛犬の写真で動画を作成する方法"],
    ],
    [
      "/aiken-shashin-seiri",
      ["増え続ける愛犬の写真を、無理なく整理する", "愛犬の写真を整理・保存する方法"],
    ],
    [
      "/uchinoko-kinenbi-douga",
      ["うちの子記念日に、思い出を残すプレゼント。", "うちの子記念日のプレゼント"],
    ],
    [
      "/dog-photo-guide",
      ["物語ひとつに、その日の一枚を", "愛犬の動く絵本に使う写真の選び方"],
    ],
  ]);

  for (const [path, [heading, metadataTitle]] of expected) {
    const response = await render(path);
    assert.equal(response.status, 200, `${path} should render`);
    const html = await response.text();
    assert.match(html, new RegExp(heading));
    assert.match(html, new RegExp(metadataTitle));
    assert.match(
      html,
      new RegExp(
        `<link rel="canonical" href="https:\\/\\/www\\.wanmemory\\.com${path}`,
      ),
    );
    assert.match(html, /"@type":"WebPage"/);
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.match(html, /"@type":"FAQPage"/);
    assert.doesNotMatch(html, /<meta name="robots" content="noindex/i);
  }
});

test("server-renders public support and legal pages", async () => {
  const expected = new Map([
    ["/contact", "お問い合わせ"],
    ["/terms", "利用規約"],
    ["/privacy", "プライバシーポリシー"],
    ["/legal", "特定商取引法に基づく表記"],
  ]);
  for (const [path, title] of expected) {
    const response = await render(path);
    assert.equal(response.status, 200, `${path} should render`);
    const html = await response.text();
    assert.match(html, new RegExp(title));
    assert.match(
      html,
      new RegExp(
        `<link rel="canonical" href="https:\\/\\/www\\.wanmemory\\.com${path}`,
      ),
    );
  }

  const legalResponse = await render("/legal");
  const legalHtml = await legalResponse.text();
  assert.match(legalHtml, /<dt>屋号<\/dt><dd>WAN MEMORY<\/dd>/);
  assert.doesNotMatch(legalHtml, /〒\d{3}-\d{4}/);
  assert.doesNotMatch(legalHtml, /href="tel:/);
  assert.match(
    legalHtml,
    /お申し込みの意思決定に先立って遅滞なく電子メールで開示/,
  );
  assert.match(legalHtml, /相談フォームの送信だけでは料金は発生しません/);
  assert.match(legalHtml, /クレジットカード決済（Stripe）/);
  assert.match(legalHtml, /決済後、制作着手前.*全額返金/);
  assert.match(legalHtml, /通常3〜5日/);
  assert.match(legalHtml, /公開期限・月額利用料なし/);

  assert.match(legalHtml, /販売事業者・運営統括責任者の氏名、所在地、電話番号<\/dt><dd>下記のメールアドレス宛てにご請求ください。/);
  const englishLegal = await (await render("/en/legal")).text();
  assert.match(englishLegal, /names, address and phone number<\/dt><dd>Please email us/);
  assert.match(englishLegal, /promptly by email before you decide whether to order/);
  for (const page of [legalHtml, englishLegal]) {
    assert.match(page, /href="mailto:info@wanmemory\.com"/);
    assert.doesNotMatch(page, /href="tel:|〒\d{3}-\d{4}/);
  }

  const contactResponse = await render("/contact");
  const contactHtml = await contactResponse.text();
  assert.match(contactHtml, /info@wanmemory\.com/);
  assert.match(contactHtml, /mailto:info@wanmemory\.com/);
  assert.doesNotMatch(contactHtml, /href="tel:|運営：/);
  assert.match(contactHtml, /href="\/legal"/);
  const homeHtml = await (await render("/")).text();
  assert.doesNotMatch(homeHtml, /"legalName"|"telephone"|"streetAddress"/);
  for (const page of [homeHtml, legalHtml, englishLegal, contactHtml]) {
    const emails = page.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) ?? [];
    assert.deepEqual([...new Set(emails)], ["info@wanmemory.com"]);
  }

  const privacyResponse = await render("/privacy");
  const privacyHtml = await privacyResponse.text();
  assert.match(privacyHtml, /カード決済にはStripeを利用/);
  assert.match(privacyHtml, /WAN MEMORYのサーバーには保存されません/);
});

test("keeps private product routes out of search results", async () => {
  for (const path of [
    "/auth",
    "/story",
    "/studio",
    "/admin",
  ]) {
    const response = await render(path);
    const html = await response.text();
    assert.match(
      html,
      /<meta name="robots" content="noindex, nofollow"\s*\/?\s*>/i,
      `${path} should be noindex`,
    );
    assert.doesNotMatch(
      html,
      /<link rel="canonical"/i,
      `${path} should not advertise a public canonical URL`,
    );
  }
  const memoryResponse = await render("/memory/share-demo");
  const memoryHtml = await memoryResponse.text();
  assert.match(
    memoryHtml,
    /<meta name="robots" content="noindex, follow"\s*\/?\s*>/i,
  );
  assert.doesNotMatch(
    memoryHtml,
    /<meta name="robots" content="[^"]*nofollow/i,
  );
  assert.doesNotMatch(memoryHtml, /<link rel="canonical"/i);
  assert.match(
    memoryHtml,
    /<meta property="og:title" content="専用ものがたりサイト"/i,
  );
  assert.match(
    memoryHtml,
    /<meta property="og:image" content="https:\/\/www\.wanmemory\.com\/api\/memory\/share-demo\/og"/i,
  );
  const personalSiteResponse = await render("/onse0613/moka");
  const personalSiteHtml = await personalSiteResponse.text();
  assert.equal(personalSiteResponse.status, 200);
  assert.match(
    personalSiteHtml,
    /<meta name="robots" content="noindex, follow"\s*\/?\s*>/i,
  );
  assert.doesNotMatch(personalSiteHtml, /<link rel="canonical"/i);
  const demoResponse = await render("/film/moka-demo");
  const demoHtml = await demoResponse.text();
  assert.doesNotMatch(demoHtml, /<meta name="robots" content="noindex/i);
  assert.match(
    demoHtml,
    /<link rel="canonical" href="https:\/\/www\.wanmemory\.com\/film\/moka-demo"/,
  );
  assert.match(
    demoHtml,
    /<meta property="og:image" content="https:\/\/www\.wanmemory\.com\/film\/moka\/05-storybook-lantern\.webp"/,
  );
});

test("server-renders the connected MVP routes", async () => {
  for (const path of [
    "/auth",
    "/story",
    "/studio",
    "/admin",
    "/film/moka-demo",
    "/memory/share-demo",
    "/onse0613/moka",
  ]) {
    const response = await render(path);
    assert.equal(response.status, 200, `${path} should render`);
  }
});

test("delivered personal sites stay public and album access stays scoped", async () => {
  const { readFile } = await import("node:fs/promises");
  const [
    manager,
    sharedPage,
    metadataPage,
    publicMemory,
    socialImage,
    migration,
    personalSite,
    slugMigration,
    publicSiteMigration,
    autoPublishMigration,
    deliveredSiteMigration,
    sequentialSlugMigration,
  ] = await Promise.all([
    readFile(new URL("app/studio/MemoryShareManager.tsx", root), "utf8"),
    readFile(
      new URL("app/memory/[shareId]/SharedMemorySite.tsx", root),
      "utf8",
    ),
    readFile(new URL("app/memory/[shareId]/page.tsx", root), "utf8"),
    readFile(new URL("app/lib/supabase/public-memory.ts", root), "utf8"),
    readFile(new URL("app/api/memory/[shareId]/og/route.ts", root), "utf8"),
    readFile(
      new URL("supabase/migrations/202607170001_memory_sharing.sql", root),
      "utf8",
    ),
    readFile(new URL("app/components/PersonalStorybookSite.tsx", root), "utf8"),
    readFile(
      new URL("supabase/migrations/202608130001_personal_site_slugs.sql", root),
      "utf8",
    ),
    readFile(
      new URL("supabase/migrations/202608180002_always_public_personal_sites.sql", root),
      "utf8",
    ),
    readFile(
      new URL("supabase/migrations/202608180003_auto_publish_delivered_personal_sites.sql", root),
      "utf8",
    ),
    readFile(
      new URL("supabase/migrations/202608180004_delivered_sites_are_public.sql", root),
      "utf8",
    ),
    readFile(
      new URL("supabase/migrations/202608180006_sequential_personal_site_slugs.sql", root),
      "utf8",
    ),
  ]);
  assert.match(manager, /このURLが、その子だけのホームページです/);
  assert.match(manager, /LINEなどで共有/);
  assert.match(manager, /t\("\{\}との思い出｜WAN MEMORY", order\.pet_name\)/);
  assert.match(manager, /制作に使った写真も、完成後に追加した写真もここでまとめて管理します/);
  assert.match(manager, /新しい写真を追加/);
  assert.match(manager, /uploadLifetimeAlbumImages/);
  assert.match(manager, /delete_lifetime_album_photo/);
  assert.doesNotMatch(manager, /\/film\/\$\{order\.id\}/);
  assert.match(
    await readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    /お届け・ホームページ/,
  );
  assert.match(
    await readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    /物語案・制作素材/,
  );
  assert.match(sharedPage, /get_shared_memory/);
  assert.match(sharedPage, /getPublicMemoryClient/);
  assert.doesNotMatch(sharedPage, /getSupabaseBrowserClient/);
  assert.match(sharedPage, /ページ情報を読み込めませんでした/);
  assert.match(sharedPage, /initialMemory\?: SharedMemoryPayload \| null/);
  assert.match(personalSite, /PERSONAL STORYBOOK SITE/);
  assert.match(
    await readFile(new URL("app/[customerSlug]/[petSlug]/page.tsx", root), "utf8"),
    /initialMemory=\{initialMemory\}/,
  );
  assert.match(
    await readFile(new URL("app/[customerSlug]/[petSlug]/page.tsx", root), "utf8"),
    /decodeURIComponent\(value\)/,
  );
  assert.match(sharedPage, /createSignedUrls\(paths, 900\)/);
  assert.match(sharedPage, /PersonalStorybookSite/);
  assert.match(personalSite, /PERSONAL STORYBOOK SITE/);
  assert.match(personalSite, /01 \/ STORYBOOK PAGES/);
  assert.match(personalSite, /02 \/ COMPLETE FILM/);
  assert.match(personalSite, /03 \/.*PHOTO ALBUM/);
  assert.match(personalSite, /id="photo-album"/);
  assert.match(personalSite, /04 \/ A LETTER FOR/);
  assert.match(personalSite, /image\.kind !== "scene_still"/);
  assert.doesNotMatch(personalSite, /THE STORY/);
  assert.doesNotMatch(sharedPage, /家族共有ページ|FAMILY MEMORY SITE/);
  assert.match(metadataPage, /generateMetadata/);
  assert.match(metadataPage, /follow: true/);
  assert.match(metadataPage, /\$\{memory\.order\.pet_name\}の動く絵本/);
  assert.match(
    metadataPage,
    /\/api\/memory\/\$\{encodeURIComponent\(shareId\)\}\/og/,
  );
  assert.match(publicMemory, /get_shared_memory/);
  assert.match(publicMemory, /Authorization: `Bearer \$\{publishableKey\}`/);
  assert.match(publicMemory, /autoRefreshToken: false/);
  assert.match(publicMemory, /createSignedUrl\(path, 90\)/);
  assert.match(socialImage, /Content-Type/);
  assert.match(socialImage, /X-Robots-Tag/);
  assert.match(migration, /manage_memory_share/);
  assert.match(migration, /order_assets_public_shared_select/);
  assert.match(migration, /where share_links\.token = p_token/);
  assert.match(manager, /share-copy-popup/);
  assert.match(manager, /URLをコピーしました/);
  assert.match(manager, /memoryAddressPath\(share\.custom_slug \|\| share\.initial_slug\)/);
  assert.match(manager, /完成すると、専用ホームページが自動で公開されます/);
  assert.match(manager, /公開期限・月額料金はありません/);
  assert.match(manager, /order\.status === "delivered"/);
  assert.doesNotMatch(manager, /共有を停止する|家族共有を始める|共有URLを新しく発行する/);
  assert.match(slugMigration, /get_shared_memory_by_slug/);
  assert.match(slugMigration, /split_part\(profile\.email, '@', 1\)/);
  assert.match(publicSiteMigration, /alter column active set default true/);
  assert.match(publicSiteMigration, /set active = true/);
  assert.doesNotMatch(publicSiteMigration, /set active = false|set token =/);
  assert.match(autoPublishMigration, /after insert or update of status on public\.orders/);
  assert.match(autoPublishMigration, /perform public\.ensure_public_personal_site\(new\.id\)/);
  assert.match(autoPublishMigration, /select id from public\.orders where status = 'delivered'/);
  assert.match(deliveredSiteMigration, /delivered_memory_for_order/);
  assert.match(deliveredSiteMigration, /orders\.status = 'delivered'/);
  assert.doesNotMatch(deliveredSiteMigration, /link\.active|share_links\.active/);
  assert.match(sequentialSlugMigration, /next_personal_pet_slug/);
  assert.match(sequentialSlugMigration, /v_number := v_number \+ 1/);
  assert.match(sequentialSlugMigration, /\|\| '-' \|\| v_number::text/);
  assert.doesNotMatch(sequentialSlugMigration, /replace\(.*id::text/);
});

test("adds the animated character to the share-code website", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, sharedPage, personalSite, payload] = await Promise.all([
    readFile(
      new URL(
        "supabase/migrations/202608120002_shared_character_sprite.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL("app/memory/[shareId]/SharedMemorySite.tsx", root),
      "utf8",
    ),
    readFile(new URL("app/components/PersonalStorybookSite.tsx", root), "utf8"),
    readFile(new URL("app/lib/supabase/public-memory.ts", root), "utf8"),
  ]);
  assert.match(migration, /get_shared_memory_by_code/);
  assert.match(migration, /asset\.category = 'character_sprite'/);
  assert.match(migration, /or asset\.category = 'character_sprite'/);
  assert.match(sharedPage, /loaded\.character\?\.storage_path/);
  assert.match(sharedPage, /characterSpriteUrl/);
  assert.match(personalSite, /CustomerCharacterGuide/);
  assert.match(payload, /character:/);
});

test("keeps delivered albums growing from one Studio photo manager", async () => {
  const { readFile } = await import("node:fs/promises");
  const [
    migration,
    studioMigration,
    captionMigration,
    manager,
    filmPage,
    personalSite,
    uploads,
    demo,
    studio,
    css,
  ] =
    await Promise.all([
      readFile(
        new URL(
          "supabase/migrations/202608180001_lifetime_photo_album.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL("supabase/migrations/202608180005_manage_lifetime_album_in_studio.sql", root),
        "utf8",
      ),
      readFile(
        new URL("supabase/migrations/202608180007_source_photo_memory_captions.sql", root),
        "utf8",
      ),
      readFile(
        new URL("app/studio/MemoryShareManager.tsx", root),
        "utf8",
      ),
      readFile(new URL("app/film/[orderId]/page.tsx", root), "utf8"),
      readFile(
        new URL("app/components/PersonalStorybookSite.tsx", root),
        "utf8",
      ),
      readFile(new URL("app/lib/supabase/uploads.ts", root), "utf8"),
      readFile(new URL("app/film/moka-demo/page.tsx", root), "utf8"),
      readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
      readFile(new URL("app/globals.css", root), "utf8"),
    ]);

  assert.match(migration, /'album_photo'/);
  assert.match(migration, /register_lifetime_album_photo/);
  assert.match(migration, /p_file_size > 20971520/);
  assert.match(migration, /v_daily_count >= 50/);
  assert.match(migration, /5368709120/);
  assert.match(migration, /album_page_for_order/);
  assert.match(migration, /when 'scene_still' then 0 when 'source_image' then 1 else 2/);
  assert.match(manager, /uploadLifetimeAlbumImages/);
  assert.match(manager, /delete_lifetime_album_photo/);
  assert.match(manager, /写真アルバムと家族共有/);
  assert.match(manager, /asset\.album_visible \? t\("外す"\) : t\("載せる"\)/);
  assert.match(
    manager,
    /\["source_image", "album_photo"\]\.includes\(asset\.category\)/,
  );
  assert.match(manager, /const target = managedPhotos\[index \+ direction\]/);
  assert.doesNotMatch(
    manager,
    /asset\.category === "source_image" && \([\s\S]{0,180}album-manager-visibility/,
  );
  assert.match(manager, /const PHOTO_BATCH_SIZE = 30/);
  assert.match(manager, /IntersectionObserver/);
  assert.match(manager, /managedPhotos\.slice\(0, visiblePhotoCount\)/);
  assert.match(manager, /pendingPhotos\.map\(\(asset\) => asset\.storage_path\)/);
  assert.doesNotMatch(manager, /掲載中|掲載する/);
  assert.doesNotMatch(manager, /アルバムから外す|アルバムに載せる/);
  assert.doesNotMatch(manager, /album-manager-kind/);
  assert.doesNotMatch(manager, /disabled=\{working \|\| index ===/);
  assert.doesNotMatch(css, /\.album-manager-item \{[^}]*opacity:/);
  assert.match(
    css,
    /\.album-manager-item:not\(\.selected\) \.album-manager-image \{ opacity: \.42; filter: grayscale\(\.55\); \}/,
  );
  assert.doesNotMatch(css, /\.album-manager-kind/);
  assert.match(manager, /className="album-manager-grid album-manager-scroll"/);
  assert.match(
    css,
    /\.album-manager-grid\.album-manager-scroll \{[^}]*display: flex;[^}]*overflow-x: auto;/,
  );
  assert.match(css, /scroll-snap-type: x mandatory/);
  assert.doesNotMatch(manager, /GROWING PHOTO ALBUM|STORY SOURCE PHOTOS/);
  assert.match(
    studio,
    /order\.status === "delivered" &&[\s\S]*deliveredTab === "delivery" && \([\s\S]*<MemoryShareManager/,
  );
  assert.doesNotMatch(
    studio,
    /order\.status !== "delivered" \? \([\s\S]{0,300}<MemoryShareManager/,
  );
  assert.match(studioMigration, /category in \('source_image', 'album_photo'\)/);
  assert.match(captionMigration, /set album_caption = left\(memory\.description, 120\)/);
  assert.match(filmPage, /redirect\(`\/studio\?order=/);
  assert.match(personalSite, /新しい思い出を追加/);
  assert.match(personalSite, /続きの写真を見る/);
  assert.match(uploads, /LIFETIME_ALBUM_MAX_EDGE = 2400/);
  assert.match(uploads, /canvas\.toBlob\(resolve, "image\/jpeg", 0\.84\)/);
  assert.match(demo, /01 \/ COMPLETE FILM/);
  assert.match(demo, /02 \/ STORYBOOK PAGES/);
  assert.match(demo, /03 \/ MOKA.*PHOTO ALBUM/);
  assert.match(demo, /完成後も写真を追加できます/);
});

test("stores and displays the day the customer met their dog", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, manager, personalSite, sharedPage, payload, badge, demo] =
    await Promise.all([
      readFile(
        new URL(
          "supabase/migrations/202608300001_personal_site_met_date.sql",
          root,
        ),
        "utf8",
      ),
      readFile(new URL("app/studio/MemoryShareManager.tsx", root), "utf8"),
      readFile(new URL("app/components/PersonalStorybookSite.tsx", root), "utf8"),
      readFile(new URL("app/memory/[shareId]/SharedMemorySite.tsx", root), "utf8"),
      readFile(new URL("app/lib/supabase/public-memory.ts", root), "utf8"),
      readFile(new URL("app/components/MeetingDayBadge.tsx", root), "utf8"),
      readFile(new URL("app/film/moka-demo/page.tsx", root), "utf8"),
    ]);
  assert.match(migration, /add column if not exists met_on date/);
  assert.match(migration, /set_personal_site_met_on/);
  assert.match(migration, /p_met_on > current_date/);
  assert.match(migration, /'met_on', v_order\.met_on/);
  assert.match(manager, /type="date"/);
  assert.match(manager, /出会った日をホームページに残す/);
  assert.match(personalSite, /<MeetingDayBadge metOn=\{metOn\}/);
  assert.match(sharedPage, /metOn=\{memory\.order\.met_on\}/);
  assert.match(payload, /met_on: string \| null/);
  assert.match(badge, /elapsed \+ 1/);
  assert.match(badge, /一緒に過ごした時間/);
  assert.match(demo, /<MeetingDayBadge metOn="2021-05-01" petName="モカ"/);
});

test("guards generated character sprites against frame-edge bleed", async () => {
  const { readFile } = await import("node:fs/promises");
  const studio = await readFile(
    new URL("app/admin/AdminStudio.tsx", root),
    "utf8",
  );

  assert.match(studio, /WEBSITE CHARACTER SPRITE PRODUCTION v1\.3/);
  assert.match(studio, /transparent_gutter_percent: 8/);
  assert.match(studio, /black_white_magenta_background_check/);
  assert.match(studio, /forbid_cross_cell_bleed: true/);
  assert.match(studio, /forbid_colored_edge_halo: true/);
  assert.match(studio, /isolated_frame_preview/);
});

test("busts cached Moka pose frames after edge cleanup", async () => {
  const { readFile } = await import("node:fs/promises");
  const [guide, styles] = await Promise.all([
    readFile(new URL("app/film/moka-demo/MokaGuide.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
  ]);
  assert.match(guide, /frameRevision = "20260812-clean-2"/);
  assert.match(guide, /\.png\?v=\$\{frameRevision\}/);
  assert.match(styles, /moka-walk-strip\.png\?v=20260812-clean-2/);
});

test("character speech waits until customers stop scrolling", async () => {
  const { readFile } = await import("node:fs/promises");
  const [mokaGuide, customerGuide] = await Promise.all([
    readFile(new URL("app/film/moka-demo/MokaGuide.tsx", root), "utf8"),
    readFile(
      new URL("app/film/[orderId]/CustomerCharacterGuide.tsx", root),
      "utf8",
    ),
  ]);
  assert.match(mokaGuide, /useState\(false\)/);
  assert.match(mokaGuide, /performance\.now\(\) - lastScrollAt < 6000/);
  assert.match(mokaGuide, /setInterval/);
  assert.match(mokaGuide, /18000/);
  assert.match(mokaGuide, /addEventListener\("scroll", hideWhileReading/);
  assert.match(customerGuide, /useState\(false\)/);
  assert.match(customerGuide, /performance\.now\(\) - lastScrollAt < 6000/);
  assert.match(customerGuide, /setInterval/);
  assert.match(customerGuide, /18000/);
  assert.match(customerGuide, /addEventListener\("scroll", hideWhileReading/);
});

test("connects every customer character sprite row to live poses", async () => {
  const { readFile } = await import("node:fs/promises");
  const [guide, styles] = await Promise.all([
    readFile(
      new URL("app/film/[orderId]/CustomerCharacterGuide.tsx", root),
      "utf8",
    ),
    readFile(new URL("app/globals.css", root), "utf8"),
  ]);

  assert.match(guide, /poseSequence = \["sit", "tilt", "happy", "wave", "rest", "idle"\]/);
  assert.match(guide, /data-activity=\{activity\}/);
  assert.match(guide, /is-\$\{activity\}/);
  assert.match(styles, /\.customer-character-sprite\.is-sit \{ background-position: 33\.333% 50%;/);
  assert.match(styles, /\.customer-character-sprite\.is-rest \{ background-position: 100% 100%;/);
  assert.match(styles, /@keyframes customer-character-speak/);
  assert.match(styles, /@keyframes customer-character-wave/);
});

test("uses the default social image when a memory URL is unavailable", async () => {
  const response = await render("/api/memory/share-demo/og");
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "http://localhost/og.png");
});

test("renders the moving storybook demo", async () => {
  const response = await render("/film/moka-demo");
  const html = await response.text();
  assert.match(html, /モカと、/);
  assert.match(html, /COMPLETE STORYBOOK SAMPLE/);
  assert.match(html, /COMPLETE FILM/);
  assert.match(html, /complete-film\.mp4/);
  assert.match(html, /約39秒/);
  assert.doesNotMatch(html, /FIVE MOVING PAGES|一場面ずつ、そっと動きはじめる/);
  assert.match(html, /雨音を待つ玄関/);
  assert.match(html, /MOKA'S PHOTO ALBUM/);
  assert.match(html, /02 \/ STORYBOOK PAGES/);
  assert.match(html, /制作に使った5枚の思い出/);
  assert.doesNotMatch(html, /FROM PHOTO TO STORYBOOK|before-after|比較位置/);
});

test("starter preview was removed", async () => {
  const { access, readFile } = await import("node:fs/promises");
  await assert.rejects(access(new URL("app/_sites-preview/", root)));
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/layout.tsx", root), "utf8"),
    readFile(new URL("package.json", root), "utf8"),
  ]);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
  assert.doesNotMatch(layout, /Starter Project|next\/font\/google/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});

test("the guided start stores the dog name and the signup and story forms reuse it", async () => {
  const { readFile } = await import("node:fs/promises");
  const [authPanel, storyWizard, migration, startStoryLink, storyStart, site] = await Promise.all(
    [
      readFile(new URL("app/auth/AuthPanel.tsx", root), "utf8"),
      readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
      readFile(
        new URL("supabase/migrations/202607160002_profile_pet_name.sql", root),
        "utf8",
      ),
      readFile(new URL("app/components/StartStoryLink.tsx", root), "utf8"),
      readFile(new URL("app/start/StoryStart.tsx", root), "utf8"),
      readFile(new URL("app/lib/site.ts", root), "utf8"),
    ],
  );
  assert.match(site, /START_STORY_HREF = "\/start"/);
  assert.match(storyStart, /STORY_START_STORAGE_KEY/);
  assert.match(storyStart, /ここではまだ注文・決済されません/);
  assert.match(storyStart, /new URLSearchParams\(\{ mode: "signup", next: storyPath, source: "start" \}\)/);
  assert.match(storyStart, /storyDestination\(planId, purpose\)/);
  assert.match(storyStart, /入力した内容を保存して、あとから続きを作れるように/);
  assert.match(storyStart, /GoogleSignIn nextPath=\{storyPath\}/);
  assert.match(storyStart, /メールアドレスで登録する/);
  assert.match(storyStart, /setStep\("signup"\)/);
  assert.match(authPanel, /愛犬のお名前/);
  assert.match(authPanel, /登録だけでは注文・決済されません/);
  assert.match(authPanel, /STORY_START_STORAGE_KEY/);
  assert.match(authPanel, /authSource === "start" && Boolean\(petName\.trim\(\)\)/);
  assert.match(authPanel, /前の画面で入力したお名前を引き継ぎました/);
  assert.match(authPanel, /pet_name: petName\.trim\(\)/);
  assert.match(authPanel, /requestedMode\(initialMode \?\? searchParams\.get\("mode"\)\)/);
  assert.match(
    authPanel,
    /mode !== "update-password" && !searchParams\.get\("confirmed"\)/,
  );
  assert.match(authPanel, /event !== "PASSWORD_RECOVERY"/);
  assert.match(authPanel, /auth\.updateUser\(\{/);
  assert.match(authPanel, /パスワード（確認）/);
  assert.match(authPanel, /確認用パスワードが一致していません。/);
  assert.match(authPanel, /パスワードを忘れた方はこちら/);
  assert.match(authPanel, /\/api\/auth\/password-reset/);
  assert.doesNotMatch(authPanel, /resetPasswordForEmail/);
  assert.match(authPanel, /setSignupConfirmationEmail\(email\.trim\(\)\)/);
  assert.match(authPanel, /role="alertdialog"/);
  assert.match(authPanel, /確認メールを送信しました。/);
  assert.match(authPanel, /メールアドレスを確認/);
  assert.match(startStoryLink, /user \? "\/story" : START_STORY_HREF/);
  assert.match(startStoryLink, /if \(!loading\) return/);
  assert.match(storyWizard, /profile\?\.primary_pet_name/);
  assert.match(storyWizard, /preAuthStart\.petName/);
  for (const eventName of [
    "story_view",
    "story_input_start",
    "story_photo_added",
    "story_step_complete",
    "story_draft_saved",
    "story_exit",
    "story_submit",
  ]) {
    assert.match(storyWizard, new RegExp(`trackEvent\\("${eventName}"`));
  }
  assert.match(storyWizard, /五つの思い出が、その子だけの物語になります/);
  assert.match(storyWizard, /最初の一場面から、物語を始めましょう/);
  assert.match(storyWizard, /ここまでを保存して、あとで続ける/);
  assert.match(storyWizard, /if \(!showAllMemoryCards && index > 0\) return null/);
  assert.match(storyWizard, /書き方に迷ったら、例を見る/);
  assert.match(
    storyWizard,
    /petName: parsed\.petName\?\.trim\(\) \|\| preferredPetName/,
  );
  assert.match(storyWizard, /new URLSearchParams\(\{ mode: "signup", next: nextPath \}\)/);
  assert.match(storyWizard, /storyDestination\(draft\.planId, draft\.intent\)/);
  assert.match(storyWizard, /favorite_memory: orderSummary\(memorySummary, draft\.intent\)/);
  assert.match(storyWizard, /const FIXED_BGM = "物語に合わせておまかせ"/);
  assert.match(
    storyWizard,
    /const FIXED_FILM_PURPOSE: FilmPurpose = "いまを残す"/,
  );
  assert.match(
    storyWizard,
    /const steps = \["愛犬のこと", "物語と写真", "確認"\]/,
  );
  assert.match(storyWizard, /purpose: FIXED_FILM_PURPOSE/);
  assert.doesNotMatch(
    storyWizard,
    /filmPurposes|selectFilmPurpose|CHOOSE YOUR FILM|虹の橋|メモリアル/,
  );
  assert.doesNotMatch(storyWizard, /<span>ナレーション<\/span>/);
  assert.match(storyWizard, /const missingFields = useMemo<MissingField\[\]>/);
  assert.match(
    storyWizard,
    /const \[photoFiles, setPhotoFiles\] = useState<PhotoDraft\[\]>/,
  );
  assert.match(storyWizard, /const MIN_MEMORY_COUNT = 5/);
  assert.match(storyWizard, /const MAX_MEMORY_COUNT = 5/);
  assert.match(storyWizard, /MAX_PHOTOS_PER_MEMORY = 3/);
  assert.match(storyWizard, /memory\.photoKeys\.length >= 1/);
  assert.match(storyWizard, /物語にしたい日と、その日の一枚/);
  assert.match(storyWizard, /createMemoryDraft\("memory-5"\)/);
  assert.doesNotMatch(storyWizard, /基準写真にする/);
  assert.match(storyWizard, /まず写真を1枚選び/);
  assert.match(storyWizard, /別の表情や場面も追加できます/);
  assert.doesNotMatch(storyWizard, /この物語を削除|物語をもう1つ追加する/);
  assert.doesNotMatch(
    storyWizard,
    /photoRestoreNotice|wan-memory-had-selected-photos|写真をもう一度選んでください/,
  );
  assert.doesNotMatch(storyWizard, /photoGuideDialogRef|referenceSlots\.map/);
  assert.match(storyWizard, /未入力\{\}項目を確認する →", missingFields\.length/);
  assert.match(storyWizard, /onClick=\{\(\) => goToStep\(item\.step\)\}/);
  assert.match(storyWizard, /if \(step === 1\) \{/);
  assert.match(migration, /add column if not exists primary_pet_name text/);
});

test("sends branded password recovery without exposing account existence", async () => {
  const { readFile } = await import("node:fs/promises");
  const [route, email, migration] = await Promise.all([
    readFile(new URL("app/api/auth/password-reset/route.ts", root), "utf8"),
    readFile(
      new URL("app/lib/email/messageNotification.ts", root),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/migrations/202608120003_password_reset_rate_limit.sql",
        root,
      ),
      "utf8",
    ),
  ]);
  assert.match(route, /admin\.auth\.admin\.generateLink/);
  assert.match(route, /type: "recovery"/);
  assert.match(route, /password_reset_request_allowed/);
  assert.match(route, /if \(allowed !== true\) return Response\.json\(\{ ok: true \}\)/);
  assert.match(route, /process\.env\.SITE_ORIGIN/);
  assert.match(email, /WAN MEMORY｜パスワード再設定のご案内/);
  assert.match(email, /新しいパスワードを設定する/);
  assert.match(email, /escapeHtml\(recoveryUrl\)/);
  assert.match(migration, /interval '2 minutes'/);
  assert.match(migration, /grant execute .* to service_role/);
});

test("concept selection requires an explicit send and stays editable before production", async () => {
  const { readFile } = await import("node:fs/promises");
  const [studio, css, migration] = await Promise.all([
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("supabase/migrations/202607160001_mvp.sql", root), "utf8"),
  ]);
  assert.match(studio, /setPendingConceptSlot\(concept\.slot\)/);
  assert.match(studio, /この案で制作希望を送る/);
  assert.match(studio, /concept-receipt-dialog/);
  assert.match(studio, /物語案をお預かりしました/);
  assert.match(studio, /絵本ページの制作へ進む前なら、何度でも変更できます/);
  assert.doesNotMatch(
    studio,
    /onClick=\{\(\) => selectConcept\(concept\.slot\)\}/,
  );
  assert.match(css, /\.concept-receipt-backdrop/);
  assert.match(migration, /status in \('concepts_ready', 'concept_selected'\)/);
  assert.match(migration, /purpose in \('いまを残す', '虹の橋メモリアル'\)/);
});

test("includes mobile breathing room, sticky conversion action, and touch story snapping", async () => {
  const { readFile } = await import("node:fs/promises");
  const [css, page, story, mobileCta] = await Promise.all([
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/components/ScrollMemoryStory.tsx", root), "utf8"),
    readFile(new URL("app/components/MobileStickyCta.tsx", root), "utf8"),
  ]);
  assert.match(css, /\.shell \{ width: calc\(100% - 40px\); \}/);
  assert.match(css, /\.mobile-sticky-cta\.visible/);
  assert.match(css, /focus-visible/);
  assert.match(css, /\.photo-guide-photo-types/);
  assert.match(page, /MobileStickyCta/);
  assert.doesNotMatch(page, /storybook-quick-facts/);
  assert.match(mobileCta, /MEMORY_VIDEO_PRICING\.price/);
  assert.doesNotMatch(mobileCta, /MEMORY_FILM_PRICING\.(?:regularPrice|launchPrice)/);
  assert.doesNotMatch(mobileCta, /通常価格|モニター/);
  assert.match(mobileCta, /制作室を見る/);
  assert.match(story, /touchstart/);
  assert.match(story, /moveToChapter\(next\)/);
});

test("keeps customer and admin work practical and safe on mobile", async () => {
  const { readFile } = await import("node:fs/promises");
  const [css, story, studio, admin, photoUploadGuide] = await Promise.all([
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(
      new URL("app/components/PhotoUploadGuideDialog.tsx", root),
      "utf8",
    ),
  ]);
  assert.match(css, /\.studio-next-action/);
  assert.match(css, /\.mobile-concept-submit/);
  assert.match(css, /\.mobile-studio-timeline/);
  assert.match(
    css,
    /\.form-grid input, \.form-grid select, \.stacked-fields textarea \{ font-size: 16px; \}/,
  );
  assert.match(css, /\.album-manager-actions button \{ min-height: 44px;/);
  assert.match(css, /\.stills-grid \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /\.stills-grid figure \{ min-width: 0; max-width: 100%;/);
  assert.match(css, /\.stills-image-frame \{[^}]*aspect-ratio: 16 \/ 9;[^}]*overflow: hidden;/);
  assert.match(css, /\.stills-grid img \{ width: 100%; height: 100%; max-width: 100%; min-width: 0; display: block; object-fit: contain;/);
  assert.match(css, /#admin-stills \.admin-photo-grid \{ grid-template-columns: repeat\(auto-fill, minmax\(180px, 240px\)\);/);
  assert.match(css, /#admin-stills \.admin-photo-grid a > \.admin-photo-thumb \{[^}]*aspect-ratio: 16 \/ 9;/);
  assert.match(css, /#admin-stills \.admin-photo-grid \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /\.admin-mobile-sections/);
  assert.match(css, /\.photo-upload-guide-list/);
  assert.match(story, /hasSeenPhotoUploadGuide/);
  assert.match(studio, /hasSeenPhotoUploadGuide/);
  assert.match(studio, /className="stills-image-frame"/);
  assert.match(admin, /Math\.abs\(ratio - 16 \/ 9\) > 0\.025/);
  assert.match(admin, /絵本ページは16:9の画像を選んでください/);
  assert.match(photoUploadGuide, /photo-upload-guide-seen:v1/);
  assert.match(photoUploadGuide, /愛犬だけが写った写真が/);
  assert.match(photoUploadGuide, /愛犬が大きく隠れている場合/);
  assert.match(photoUploadGuide, /あらかじめご了承ください/);
  assert.match(photoUploadGuide, /onTouchStart/);
  assert.match(photoUploadGuide, /onTouchEnd/);
  assert.match(photoUploadGuide, /FIRST PHOTO GUIDE · 1 \/ 2/);
  assert.match(photoUploadGuide, /FIRST PHOTO GUIDE · 2 \/ 2/);
  assert.match(css, /\.photo-upload-guide-track/);
  assert.match(css, /touch-action: pan-y/);
  assert.match(photoUploadGuide, /rememberPhotoUploadGuide/);
  assert.match(css, /\.photo-guide-backdrop \{[^}]*z-index: 1200;/);
  assert.match(css, /\.photo-guide-backdrop \{[^}]*place-items: center;/);
  assert.match(studio, /NEXT ACTION · 今やること/);
  assert.match(studio, /hasPendingConceptChange/);
  assert.match(studio, /id="materials"/);
  assert.match(studio, /id="delivery"/);
  assert.match(studio, /id="review-video"/);
  assert.match(admin, /まだ納品されていません/);
  assert.match(admin, /お客様名・ファイル名・用途を確認しました/);
  assert.match(admin, /disabled=\{\s*saving \|\|\s*!videoChecked/);
  assert.match(admin, /onChange=\{selectVideo\}/);
  assert.match(admin, /id="admin-photos"/);
  assert.match(admin, /構成案作成データをダウンロード/);
  assert.match(admin, /絵本画像制作データをダウンロード/);
  assert.match(admin, /工程別のAI制作データ/);
  assert.match(admin, /動画制作へ進む/);
  assert.match(admin, /動画生成AI用プロンプト5本/);
  assert.doesNotMatch(
    admin,
    /工程別のCodex制作データ|Runway制作へ進む|Codex에서 받은 구성안|STORY · Gen-4|Gen-4 · 5秒/,
  );
  assert.match(admin, /storage\s*\.from\("order-assets"\)\s*\.download/);
  assert.match(admin, /import\("fflate"\)/);
  assert.match(admin, /photo-manifest\.json/);
  assert.doesNotMatch(admin, /createLandscape16x9/);
  assert.doesNotMatch(admin, /runway_16x9/);
  assert.doesNotMatch(admin, /runway_16x9_archive_path/);
  assert.match(admin, /requested_ai_output/);
  assert.match(admin, /source_photos/);
  assert.match(admin, /wan-memory-storybook-production-export-4\.1/);
  assert.match(
    admin,
    /allArchivePhotos\.filter\([\s\S]*?photo\.memory && photo\.photoPosition === 1/,
  );
  assert.match(admin, /photos_per_story: 1/);
  assert.match(admin, /未選択写真は制作に使用しません/);
  assert.match(admin, /STORYBOOK_STYLE_PROFILE/);
  assert.match(admin, /MEMORY_STORYBOOK_PRODUCTION_PROTOCOL/);
  assert.match(admin, /CONCEPT_PROPOSAL_PROMPT/);
  assert.match(admin, /STORYBOOK_IMAGE_PROMPT/);
  assert.match(admin, /production_protocol/);
  assert.match(admin, /original-aspect-ratio photo/);
  assert.match(admin, /transition_rules/);
  assert.match(admin, /direct_curved_page_turn_between_story_clips/);
  assert.match(admin, /bridge_backgrounds_allowed: false/);
  assert.match(admin, /admin_resolve_revision/);
  assert.match(admin, /admin_resolve_message/);
  assert.match(admin, /admin_register_video_asset/);
  assert.doesNotMatch(admin, /onChange=\{uploadFinalVideo\}/);
});

test("enforces operational workflow rules in the database boundary", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, lockdown, story, studio, admin] = await Promise.all([
    readFile(
      new URL(
        "supabase/migrations/202607210001_operations_hardening.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/post_deploy/operations_lockdown_after_admin_deploy.sql",
        root,
      ),
      "utf8",
    ),
    readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
  ]);
  assert.match(migration, /at least 5 source images are required/);
  assert.match(migration, /revision_used >= v_order\.revision_limit/);
  assert.match(
    migration,
    /status not in \('awaiting_materials', 'cancelled'\)/,
  );
  assert.match(
    migration,
    /create or replace function public\.admin_update_order/,
  );
  assert.match(
    migration,
    /create or replace function public\.admin_register_video_asset/,
  );
  assert.match(migration, /'review_video'/);
  assert.match(migration, /insert into public\.order_events/);
  assert.match(lockdown, /drop policy if exists orders_admin_update/);
  assert.match(story, /memory\.photoKeys\.length >= 1/);
  assert.match(story, /beforeunload/);
  assert.match(story, /photo-selection-feedback/);
  assert.match(studio, /revisionsRemaining/);
  assert.match(admin, /rpc\("admin_update_order"/);
  assert.doesNotMatch(admin, /from\("orders"\)\.update/);
});

test("blocks launch-critical skips and records consent and customer approval", async () => {
  const { readFile } = await import("node:fs/promises");
  const [release, marker, story, studio, admin, cron, readme] =
    await Promise.all([
      readFile(
        new URL("supabase/migrations/202607210003_release_readiness.sql", root),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202607210002_operations_lockdown.sql",
          root,
        ),
        "utf8",
      ),
      readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
      readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
      readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
      readFile(new URL("app/api/cron/cleanup-drafts/route.ts", root), "utf8"),
      readFile(new URL("README.md", root), "utf8"),
    ]);
  assert.match(release, /customer_approved_at/);
  assert.match(
    release,
    /create or replace function public\.customer_approve_review/,
  );
  assert.match(release, /open revision must be resolved before delivery/);
  assert.match(release, /payment must be confirmed before production/);
  assert.match(
    release,
    /current consent record required before video production/,
  );
  assert.match(release, /age required/);
  assert.match(release, /personality required/);
  assert.match(release, /favorite memory required/);
  assert.match(release, /message to pet required/);
  assert.match(
    release,
    /create or replace function public\.bootstrap_first_admin/,
  );
  assert.doesNotMatch(release, /\('customer_review', 'quality_check'\)/);
  assert.doesNotMatch(marker, /drop policy if exists orders_admin_update/);
  assert.match(
    marker,
    /post_deploy\/operations_lockdown_after_admin_deploy\.sql/,
  );
  assert.match(story, /externalAiConsent/);
  assert.match(story, /p_ai_notice_version|ai_notice_version/);
  assert.match(studio, /fetch\("\/api\/customer\/review-approval"/);
  assert.match(studio, /この映像で確定する/);
  assert.match(studio, /readOnlyPreview/);
  assert.match(admin, /未対応あり/);
  assert.match(admin, /この映像で納品を再試行/);
  assert.match(admin, /order\.customer_approved_at/);
  assert.match(cron, /Bearer \$\{cronSecret\}/);
  assert.match(cron, /expire_memory_order_draft/);
  assert.match(readme, /bootstrap_first_admin/);
  assert.match(
    readme,
    /supabase\/post_deploy\/operations_lockdown_after_admin_deploy\.sql/,
  );
});

test("requires a fresh scene-stills publication before video production", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, studio, admin, css] = await Promise.all([
    readFile(
      new URL(
        "supabase/migrations/202607270001_stills_review_hardening.sql",
        root,
      ),
      "utf8",
    ),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
  ]);
  assert.match(migration, /\('concept_selected', 'stills_review'\)/);
  assert.doesNotMatch(migration, /\('concept_selected', 'production'\)/);
  assert.match(
    migration,
    /open stills change request must be republished first/,
  );
  assert.match(migration, /stills_approved_asset_ids/);
  assert.match(migration, /admin_begin_stills_revision/);
  assert.match(studio, /hasOpenStillsChange/);
  assert.match(studio, /公開後にもう一度ご確認ください/);
  assert.match(studio, /className="stills-approval-action"/);
  assert.match(studio, /revision-form stills-change-form/);
  assert.match(studio, /調整をご希望の場合/);
  assert.match(studio, /data-disabled=\{stillsApprovalChecked \? "true" : "false"\}/);
  assert.match(studio, /disabled=\{stillsApprovalChecked\}/);
  assert.match(studio, /上の同意チェックを外してください/);
  assert.match(
    css,
    /\.stills-change-form \.revision-scene-picker label span \{ color: #4f4a43; \}/,
  );
  assert.match(css, /\.stills-change-form textarea \{ color: var\(--ink\);/);
  assert.match(css, /\.stills-change-form\.disabled \.revision-scene-picker/);
  assert.match(admin, /調整を開始する/);
  assert.doesNotMatch(admin, /concept_selected: \["production"\]/);
});

test("keeps displayed policy dates and stored consent versions aligned", async () => {
  const { readFile } = await import("node:fs/promises");
  const [
    consent,
    terms,
    privacy,
    migration,
    storybookMigration,
    revisionMigration,
    fiveSecondMigration,
    revisionLimitMigration,
  ] =
    await Promise.all([
      readFile(new URL("app/lib/consent.ts", root), "utf8"),
      readFile(new URL("app/terms/page.tsx", root), "utf8"),
      readFile(new URL("app/privacy/page.tsx", root), "utf8"),
      readFile(
        new URL(
          "supabase/migrations/202607270002_consent_version_alignment.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608020001_moving_storybook_captions.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608170002_scene_based_revision_allowances.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608170003_five_second_story_clips.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608230002_revision_limits_2_1.sql",
          root,
        ),
        "utf8",
      ),
    ]);
  assert.match(consent, /terms: "2026-11-19-video-plan-v1"/);
  assert.match(terms, /同意版 2026-11-19-video-plan-v1/);
  const planMigration = await readFile(new URL("supabase/migrations/202611190001_video_only_plan.sql", root), "utf8");
  assert.match(planMigration, /o\.terms_version = '2026-11-19-video-plan-v1'/);
  assert.match(planMigration, /o\.plan_id = 'memory-film' and o\.terms_version = '2026-08-23-revision-2-1-v1'/);
  assert.match(consent, /privacy: "2026-07-27"/);
  assert.match(consent, /aiNotice: "2026-08-23-revision-2-1-v1"/);
  assert.match(
    terms,
    /絵本2場面・確認映像1場面の修正枠、決済・キャンセル案内更新：2026年8月23日（同意版\s*2026-08-23-revision-2-1-v1）/,
  );
  assert.match(
    privacy,
    /決済情報の取り扱いに関する案内更新：2026年7月29日（同意版 2026-07-27/,
  );
  assert.match(migration, /o\.terms_version = '2026-07-27'/);
  assert.match(migration, /current policy versions required/);
  assert.match(storybookMigration, /2026-08-02-storybook-v1/);
  assert.match(storybookMigration, /order_has_current_consents/);
  assert.match(storybookMigration, /create_memory_order/);
  assert.match(storybookMigration, /save_memory_order_draft/);
  assert.match(storybookMigration, /accept_order_consents/);
  assert.match(revisionMigration, /2026-08-17-scene-revision-v1/);
  assert.match(revisionMigration, /order_has_current_consents/);
  assert.match(fiveSecondMigration, /2026-08-17-five-second-stories-v1/);
  assert.match(fiveSecondMigration, /drop function if exists public\.admin_set_expanded_story_slots/);
  assert.match(revisionLimitMigration, /2026-08-23-revision-2-1-v1/);
  assert.match(revisionLimitMigration, /order_has_current_consents/);
});

test("sends customers directly to the current consent record", async () => {
  const { readFile } = await import("node:fs/promises");
  const [studio, admin] = await Promise.all([
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
  ]);
  assert.match(studio, /if \(\s*!consentCurrent[\s\S]*?href: "#consent-renewal"/);
  assert.match(studio, /title: "現在の同意内容を確認"/);
  assert.match(studio, /3項目の同意を注文に記録する/);
  assert.match(admin, /お客様が制作室へログインし、画面上部の「現在の同意内容を確認する」/);
  assert.match(
    admin,
    /order\.status === "delivered"[\s\S]*?この注文はすでに最終納品済みです。現在の完成映像はお客様の制作室と専用ホームページで確認できます。/,
  );
});

test("limits storybook and video revisions to separate two-and-one scene allowances", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, limits, studio, admin, types, pricing, terms, legal, css] =
    await Promise.all([
      readFile(
        new URL(
          "supabase/migrations/202608170002_scene_based_revision_allowances.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608230002_revision_limits_2_1.sql",
          root,
        ),
        "utf8",
      ),
      readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
      readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
      readFile(new URL("app/lib/supabase/types.ts", root), "utf8"),
      readFile(new URL("app/components/LivePriceCard.tsx", root), "utf8"),
      readFile(new URL("app/terms/page.tsx", root), "utf8"),
      readFile(new URL("app/legal/page.tsx", root), "utf8"),
      readFile(new URL("app/globals.css", root), "utf8"),
    ]);

  assert.match(limits, /alter column revision_limit set default 1/);
  assert.match(limits, /alter column stills_revision_limit set default 2/);
  assert.match(limits, /new\.revision_limit := 1/);
  assert.match(limits, /new\.stills_revision_limit := 2/);
  assert.match(migration, /p_memory_ids uuid\[\]/);
  assert.match(migration, /revision_used \+ v_scene_count/);
  assert.match(migration, /stills_revision_used \+ v_scene_count/);
  assert.match(migration, /revision scene limit reached/);
  assert.match(migration, /stills revision scene limit reached/);
  assert.match(migration, /revoke insert, update, delete on public\.revision_requests/);
  assert.match(studio, /revisionMemoryIds/);
  assert.match(studio, /stillsChangeMemoryIds/);
  assert.match(studio, /p_memory_ids: revisionMemoryIds/);
  assert.match(studio, /p_memory_ids: stillsChangeMemoryIds/);
  assert.match(studio, /t\("今回 "\)\}\{revisionMemoryIds\.length\}\{t\("場面使用/);
  assert.match(studio, /t\("今回 "\)\}\{stillsChangeMemoryIds\.length\}\{t\("場面使用/);
  assert.match(admin, /revision\.scene_count \?\? 1/);
  assert.match(types, /memory_ids: string\[\] \| null/);
  assert.match(types, /scene_count: number \| null/);
  assert.match(pricing, /絵と文章2場面・映像1場面まで修正/);
  assert.match(terms, /絵本ページと物語文について合計2場面/);
  assert.match(terms, /確認映像については別に合計1場面/);
  assert.match(legal, /絵本ページと物語文の修正2場面/);
  assert.match(legal, /確認映像の修正1場面/);
  assert.match(css, /\.revision-scene-picker/);
});

test("uses the permanent standard price for new consultations", async () => {
  const { readFile } = await import("node:fs/promises");
  const [pricing, migration, legal] = await Promise.all([
    readFile(new URL("app/lib/pricing.ts", root), "utf8"),
    readFile(
      new URL(
        "supabase/migrations/202610150001_permanent_memory_film_price.sql",
        root,
      ),
      "utf8",
    ),
    readFile(new URL("app/legal/page.tsx", root), "utf8"),
  ]);

  assert.match(pricing, /price: 12_800/);
  assert.doesNotMatch(pricing, /launchPrice|regularPrice|launchLimit/);
  assert.match(migration, /select 12800, 12800, 0, 0, 0, false/);
  assert.match(migration, /alter column regular_price set default 12800/);
  assert.match(migration, /v_regular_price integer := 12800/);
  assert.match(migration, /v_price := 12800/);
  assert.match(migration, /Resolve existing higher-priced Stripe sessions/);
  const legalHtml = (await (await render("/legal")).text()).replaceAll("<!-- -->", "");
  assert.match(legalHtml, /動画プラン ¥4,980（税込）/);
  assert.match(legalHtml, /ホームページ付きプラン ¥12,800（税込）/);
  assert.doesNotMatch(legal, /初期20組|モニター価格|14,800/);
});

test("records first-twenty production metrics through an admin-only RPC", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, admin, types] = await Promise.all([
    readFile(
      new URL("supabase/migrations/202607270003_production_metrics.sql", root),
      "utf8",
    ),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/lib/supabase/types.ts", root), "utf8"),
  ]);
  assert.match(migration, /admin_save_production_metrics/);
  assert.match(migration, /production metrics must be nonnegative/);
  assert.match(migration, /production_metrics_saved/);
  assert.match(admin, /FIRST 20 METRICS/);
  assert.match(admin, /動画制作ツール使用クレジット/);
  assert.match(admin, /rpc\(\s*"admin_save_production_metrics"/);
  assert.match(types, /runway_credits_used: number/);
});

test("approves review videos and dispatches admin push from one server route", async () => {
  const { readFile } = await import("node:fs/promises");
  const [studio, route] = await Promise.all([
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/api/customer/review-approval/route.ts", root), "utf8"),
  ]);

  assert.match(studio, /fetch\("\/api\/customer\/review-approval"/);
  assert.doesNotMatch(
    studio,
    /notifyAdminFromCustomer\(order\.id, "review_approved"/,
  );
  assert.match(route, /rpc\("customer_approve_review"/);
  assert.match(route, /type: "review_approved"/);
  assert.match(route, /eventKey: approvedAt/);
  assert.match(route, /notificationDelivered/);
});

test("sends a warm personal-site guide after final delivery", async () => {
  const { readFile } = await import("node:fs/promises");
  const admin = await readFile(
    new URL("app/admin/AdminStudio.tsx", root),
    "utf8",
  );

  assert.match(admin, /const notifyFinalDelivery = async/);
  assert.match(admin, /\.from\("share_links"\)/);
  assert.match(admin, /ちゃんだけの専用ホームページも公開されました/);
  assert.match(admin, /写真アルバムには、これからも新しい写真を追加できます/);
  assert.match(admin, /これから先の思い出もたくさん積み重ねていただけたら嬉しいです/);
  assert.match(admin, /await notifyFinalDelivery\(order\)/);
  assert.match(admin, /案内メッセージと通知メールを送りました/);
});

test("records and enforces consolidated photo-rights and external-service consent", async () => {
  const { readFile } = await import("node:fs/promises");
  const [peopleConsent, story, studio, admin, privacy, terms] = await Promise.all([
    readFile(
      new URL(
        "supabase/migrations/202607210004_people_photo_consent.sql",
        root,
      ),
      "utf8",
    ),
    readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/privacy/page.tsx", root), "utf8"),
    readFile(new URL("app/terms/page.tsx", root), "utf8"),
  ]);
  assert.match(peopleConsent, /contains_people boolean/);
  assert.match(peopleConsent, /photo_rights_consented_at/);
  assert.match(peopleConsent, /depicted_people_consented_at/);
  assert.match(peopleConsent, /minor_guardian_consented_at/);
  assert.match(peopleConsent, /enforce_current_order_consents_trigger/);
  assert.match(
    peopleConsent,
    /current photo, people, minor and external service consent records are required before video processing/,
  );
  assert.match(story, /完成作品から人物をすべて除いて愛犬だけの場面/);
  assert.match(story, /外部AIサービス/);
  assert.doesNotMatch(story, /Runway|ChatGPT|OpenAI|GPT/);
  assert.match(story, /photo_rights_consent_accepted/);
  assert.match(studio, /p_people_policy_version/);
  assert.match(admin, /人物写真の取り扱い/);
  assert.match(admin, /people_fully_removed_no_human_rendering/);
  assert.match(admin, /사람이 있던 자리를 다른 물건으로 채우지 않는다/);
  assert.match(privacy, /人物が写っている写真の取り扱い/);
  assert.match(privacy, /人物の顔・身体・手足・衣服・シルエット・影を完成作品に描画または生成しません/);
  assert.match(studio, /完成作品から人物をすべて除き/);
  assert.match(terms, /完成作品から人物をすべて除き/);
  assert.doesNotMatch(`${story}\n${studio}\n${privacy}\n${terms}`, /後ろ姿などお顔が分からない形/);
  assert.match(privacy, /外部サービスでのデータの取り扱い/);
  assert.doesNotMatch(story, /広告利用や当社のAI学習には使用しません/);
});

test("stores exactly five stories with required scene photos", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, upgrade, rules, story, uploads, admin, studio, css] =
    await Promise.all([
      readFile(
        new URL("supabase/migrations/202607210005_memory_entries.sql", root),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608020002_story_scene_sources.sql",
          root,
        ),
        "utf8",
      ),
      readFile(
        new URL(
          "supabase/migrations/202608020003_five_story_source_lock.sql",
          root,
        ),
        "utf8",
      ),
      readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
      readFile(new URL("app/lib/supabase/uploads.ts", root), "utf8"),
      readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
      readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
      readFile(new URL("app/globals.css", root), "utf8"),
    ]);
  assert.match(migration, /create table if not exists public\.order_memories/);
  assert.match(migration, /add column if not exists memory_id uuid/);
  assert.match(upgrade, /memory_photo_sort_order smallint/);
  assert.match(upgrade, /not between 1 and 3/);
  assert.match(rules, /v_memory_count <> 5/);
  assert.match(rules, /cardinality\(coalesce\(p_client_keys/);
  assert.match(story, /const MIN_MEMORY_COUNT = 5/);
  assert.match(story, /const MAX_MEMORY_COUNT = 5/);
  assert.match(story, /五つの思い出が、その子だけの物語になります/);
  assert.match(story, /その子らしい反応を書く/);
  assert.match(story, /この物語の場面写真/);
  assert.match(story, /save_order_memory_entry/);
  assert.match(story, /MAX_PHOTOS_PER_MEMORY = 3/);
  assert.match(story, /memory\.photoKeys\.length\s*<\s*MAX_PHOTOS_PER_MEMORY/);
  assert.match(story, /createMemoryDraft\("memory-5"\)/);
  assert.match(story, /while \(memories\.length < MIN_MEMORY_COUNT\)/);
  assert.match(story, /className="memory-entry-toggle"/);
  assert.match(story, /aria-expanded=\{expanded\}/);
  assert.match(story, /入力完了 ✓/);
  assert.match(
    story,
    /setActiveMemoryKey\([\s\S]*?current === memory\.clientKey[\s\S]*?memory\.clientKey/,
  );
  assert.match(story, /if \(currentStepMissingFields\.length > 0\)/);
  assert.match(story, /このステップの必須項目をすべて入力してください/);
  assert.match(story, /assign_memory_photos/);
  assert.match(story, /prune_order_memories/);
  assert.match(story, /save_order_production_fields/);
  assert.match(uploads, /const fileKey = `\$\{file\.name\}:\$\{file\.size\}`/);
  assert.match(admin, /動画制作データをダウンロード/);
  assert.match(admin, /primary_scene_source/);
  assert.match(studio, /studio-memory-list/);
  assert.match(studio, /studio-story-photo-add/);
  assert.doesNotMatch(studio, /makeStoryPhotoPrimary|基準写真に変更/);
  assert.match(studio, /order\.photo_analysis_status !== "approved"/);
  assert.match(admin, /storyScenes/);
  assert.match(admin, /5つすべての物語の場面/);
  assert.match(rules, /admin_set_memory_primary_photo/);
  assert.match(rules, /enforce_source_photo_edit_window_trigger/);
  assert.match(rules, /each story must appear exactly once in every concept/);
  assert.match(css, /\.memory-entry-card/);
  assert.match(css, /\.memory-entry-toggle/);
  assert.match(css, /\.step-required-panel/);
});

test("uses story-specific photo sources and lets admins reopen approved photos", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, sourceLock, approvalFreeze, changePermission, relaxedDescription, story, admin, studio, types, css] = await Promise.all([
    readFile(
      new URL(
        "supabase/migrations/202608020002_story_scene_sources.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/migrations/202608020003_five_story_source_lock.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/migrations/202608170005_source_approval_freeze.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/migrations/202608170006_admin_photo_change_permission.sql",
        root,
      ),
      "utf8",
    ),
    readFile(
      new URL(
        "supabase/migrations/202608170001_relax_story_description_minimum.sql",
        root,
      ),
      "utf8",
    ),
    readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/lib/supabase/types.ts", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
  ]);

  assert.match(types, /memory_photo_sort_order: number \| null/);
  assert.match(
    types,
    /photoAnalysisStatus: order\.photo_analysis_status \?\? "needs_customer_input"/,
  );
  assert.match(migration, /memory_photo_sort_order smallint/);
  assert.match(
    migration,
    /create or replace function public\.save_order_production_fields/,
  );
  assert.match(
    migration,
    /create or replace function public\.assign_memory_photos/,
  );
  assert.match(migration, /category = 'source_image'/);
  assert.match(migration, /photo_analysis_status = 'pending_operator_review'/);
  assert.match(migration, /create or replace function public\.prune_order_memories/);
  assert.match(migration, /global_appearance_references', false/);
  assert.match(sourceLock, /確認済みの写真は変更できません/);
  assert.match(sourceLock, /five stories are required before source approval/);
  assert.match(approvalFreeze, /enforce_source_approval_freeze_trigger/);
  assert.match(approvalFreeze, /STORY SOURCE REVIEW approval cannot be revoked/);
  assert.match(approvalFreeze, /承認済みの制作素材は変更できません/);
  assert.match(approvalFreeze, /if public\.is_admin\(\) then/);
  assert.match(changePermission, /source_photo_change_open boolean/);
  assert.match(
    changePermission,
    /create or replace function public\.admin_set_source_photo_change_open/,
  );
  assert.match(
    changePermission,
    /if coalesce\(v_order\.source_photo_change_open, false\) then/,
  );
  assert.match(
    changePermission,
    /source_photo_change_open = case when p_status = 'approved' then false/,
  );
  assert.doesNotMatch(
    changePermission,
    /payment_status|quoted_price|stripe/i,
  );

  assert.match(story, /まず写真を1枚選び/);
  assert.match(story, /Boolean\(memory\.description\.trim\(\)\)/);
  assert.doesNotMatch(story, /30文字以上|基準写真にする/);
  assert.match(relaxedDescription, /between 1 and 2000/);
  assert.match(
    relaxedDescription,
    /create or replace function public\.save_order_memory_entry/,
  );
  assert.match(story, /FIXED_FILM_STYLE/);
  assert.doesNotMatch(story, /referencePhotosComplete/);
  assert.match(story, /仕上がりの表現について確認しました/);
  assert.match(story, /save_order_production_fields/);
  assert.match(story, /assign_memory_photos/);
  assert.doesNotMatch(story, /Runway|ChatGPT|OpenAI|GPT|prompt|credit/i);

  assert.match(admin, /admin_set_photo_analysis_status/);
  assert.match(admin, /order\.status === "materials_submitted"/);
  assert.match(admin, /p_status: "reviewing_materials"/);
  assert.match(admin, /物語と写真を承認する/);
  assert.match(admin, /物語ごとの制作素材チェック/);
  assert.match(admin, /admin-reference-photo-list/);
  assert.match(admin, /storyPhotos\.map/);
  assert.match(admin, /登録写真\{storyPhotos\.length\}枚/);
  assert.match(admin, /基準写真に選ぶ/);
  assert.match(admin, /makeAdminStoryPhotoPrimary/);
  assert.match(admin, /このお客様の写真・文章変更を許可する/);
  assert.match(admin, /admin_set_source_photo_change_open/);
  assert.doesNotMatch(admin, /承認を取り消し、追加確認を連絡する/);
  assert.match(studio, /STORY SOURCE REVIEWで承認された写真です/);
  assert.match(studio, /現在の決済・制作状況にかかわらず写真と文章を変更できます/);
  assert.match(
    studio,
    /photo_analysis_status === "approved"[\s\S]*title: "物語案を準備しています"/,
  );
  assert.match(studio, /写真とお預かり内容の確認は完了しました/);
  assert.match(studio, /applySavedMemory\(\);[\s\S]*loadDetails\(order\.id\)[\s\S]*applySavedMemory\(\);/);
  assert.match(studio, /order\.source_photo_change_open/);
  assert.doesNotMatch(studio, /写真の変更を相談する/);
  assert.match(css, /\.memory-photo-role/);
  assert.match(css, /\.admin-reference-photo-list/);
  assert.match(css, /\.memory-photo-linker \{[^}]*order: -1/);
  assert.match(css, /\.review-memory-photos/);
});

test("stores storybook page sentences and burns them into the final video", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, types, admin, studio, renderRoute, assembler, css] =
    await Promise.all([
      readFile(
        new URL(
          "supabase/migrations/202608020001_moving_storybook_captions.sql",
          root,
        ),
        "utf8",
      ),
      readFile(new URL("app/lib/supabase/types.ts", root), "utf8"),
      readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
      readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
      readFile(new URL("app/api/admin/render/route.ts", root), "utf8"),
      readFile(new URL("scripts/assemble_film.py", root), "utf8"),
      readFile(new URL("app/globals.css", root), "utf8"),
    ]);

  assert.match(migration, /add column if not exists story_caption text/);
  assert.match(migration, /admin_update_scene_caption/);
  assert.match(migration, /every scene still requires a story caption/);
  assert.match(types, /story_caption: string \| null/);
  assert.match(admin, /p_story_caption: caption/);
  assert.match(admin, /allSceneCaptionsReady/);
  assert.match(studio, /stills-story-caption/);
  assert.match(studio, /asset\.story_caption/);
  assert.match(renderRoute, /captions\.json/);
  assert.match(renderRoute, /--captions-json/);
  assert.match(assembler, /make_story_caption_overlay/);
  assert.match(assembler, /burn_story_captions/);
  assert.doesNotMatch(assembler, /expanded_clip_numbers/);
  assert.match(assembler, /wrap_ending_lines/);
  assert.match(assembler, /max_width = W - 360/);
  assert.match(assembler, /映像下の専用余白に物語の字幕を入れています/);
  assert.match(assembler, /page_curl_filter/);
  assert.match(assembler, /boundary = "W\*P\+/);
  assert.match(assembler, /tpad=start_mode=clone:start_duration=/);
  assert.match(assembler, /stop_mode=clone:stop_duration=/);
  assert.match(assembler, /CARD_DISSOLVE_SECONDS if first_story/);
  assert.match(assembler, /ENDING_DISSOLVE_SECONDS if last_story/);
  assert.doesNotMatch(assembler, /PHOTO_HOLD_SECONDS/);
  assert.match(renderRoute, /3 \+ 25 \+ 7 \+ 4 \* 0\.95/);
  assert.doesNotMatch(renderRoute, /expanded_story_selection_missing/);
  assert.match(admin, /全5本 · 各5秒/);
  assert.match(admin, /total_story_video_seconds: 25/);
  assert.doesNotMatch(admin, /10秒にする重要な物語/);
  assert.match(studio, /5つの物語を各5秒で制作/);
  assert.match(studio, /完成約40秒/);
  assert.match(studio, /order\.stills_revision_limit/);
  assert.match(studio, /order\.revision_limit/);
  assert.match(css, /\.stills-story-caption/);
});

test("autosaves all story steps and photos, then resumes the same account", async () => {
  const { readFile } = await import("node:fs/promises");
  const [migration, uploads, story, cleanup] = await Promise.all([
    readFile(
      new URL("supabase/migrations/202607240001_story_autosave.sql", root),
      "utf8",
    ),
    readFile(new URL("app/lib/supabase/uploads.ts", root), "utf8"),
    readFile(new URL("app/story/StoryWizard.tsx", root), "utf8"),
    readFile(new URL("app/api/cron/cleanup-drafts/route.ts", root), "utf8"),
  ]);
  assert.match(migration, /create table if not exists public\.story_drafts/);
  assert.match(
    migration,
    /create table if not exists public\.story_draft_assets/,
  );
  assert.match(migration, /current_step smallint/);
  assert.match(
    migration,
    /create or replace function public\.save_story_draft/,
  );
  assert.match(
    migration,
    /create or replace function public\.promote_story_draft_assets/,
  );
  assert.match(uploads, /uploadStoryDraftImage/);
  assert.match(uploads, /story_draft_assets/);
  assert.match(story, /wan-memory-story-draft-/);
  assert.match(story, /p_current_step: step/);
  assert.match(story, /前回の続きから再開しました/);
  assert.match(story, /写真と入力内容を保存しました/);
  assert.match(story, /photo\.status === "error"/);
  assert.match(story, /再試行/);
  assert.match(cleanup, /expiredStoryDrafts/);
});

test("keeps Vercel and Sites build outputs separate", async () => {
  const { readFile } = await import("node:fs/promises");
  const [packageSource, vercelSource] = await Promise.all([
    readFile(new URL("package.json", root), "utf8"),
    readFile(new URL("vercel.json", root), "utf8"),
  ]);
  const packageJson = JSON.parse(packageSource);
  const vercel = JSON.parse(vercelSource);
  assert.equal(packageJson.engines.node, "22.x");
  assert.equal(
    packageJson.scripts["build:sites"],
    "WRANGLER_LOG_PATH=.wrangler/wrangler.log vinext build",
  );
  assert.equal(packageJson.scripts["build:vercel"], "next build");
  assert.equal(vercel.framework, "nextjs");
  assert.equal(vercel.buildCommand, "npm run build:vercel");
  assert.equal(vercel.outputDirectory, ".next");
  assert.equal(vercel.crons[0].path, "/api/cron/cleanup-drafts");
});

test("loads Vercel Web Analytics from the root layout", async () => {
  const { readFile } = await import("node:fs/promises");
  const [layout, packageSource] = await Promise.all([
    readFile(new URL("app/layout.tsx", root), "utf8"),
    readFile(new URL("package.json", root), "utf8"),
  ]);
  assert.match(layout, /from "@vercel\/analytics\/next"/);
  assert.match(layout, /<Analytics \/>/);
  assert.ok(JSON.parse(packageSource).dependencies["@vercel/analytics"]);
});

test("loads Google Tag Manager while excluding customer and operator URLs", async () => {
  const { readFile } = await import("node:fs/promises");
  const [layout, tagManager, analyticsConfig, nextConfig, privacy] = await Promise.all([
    readFile(new URL("app/layout.tsx", root), "utf8"),
    readFile(new URL("app/components/GoogleTagManager.tsx", root), "utf8"),
    readFile(new URL("app/lib/analytics-config.ts", root), "utf8"),
    readFile(new URL("next.config.ts", root), "utf8"),
    readFile(new URL("app/privacy/page.tsx", root), "utf8"),
  ]);

  assert.match(layout, /<GoogleTagManager\s*\/>/);
  assert.match(tagManager, /GTM-WBMHCBXJ/);
  assert.match(tagManager, /G-31J209RFN1/);
  assert.match(analyticsConfig, /"aiken-shashin-douga"/);
  assert.match(analyticsConfig, /"aiken-shashin-seiri"/);
  assert.match(tagManager, /ga-disable-/);
  assert.match(analyticsConfig, /pathname\.startsWith\("\/admin\/"\)/);
  assert.match(analyticsConfig, /pathname\.startsWith\("\/memory\/"\)/);
  assert.match(analyticsConfig, /pathname !== "\/film\/moka-demo"/);
  assert.match(analyticsConfig, /remaining top-level dynamic routes are customer website slugs/);
  assert.match(nextConfig, /https:\/\/www\.googletagmanager\.com/);
  assert.match(nextConfig, /https:\/\/\*\.google-analytics\.com/);
  assert.match(privacy, /アクセス解析にはGoogle/);
  assert.match(privacy, /お客様専用サイト、チャットはClarityの記録対象外/);
});

test("records only public marketing pages with Microsoft Clarity", async () => {
  const { readFile } = await import("node:fs/promises");
  const [layout, clarity, nextConfig, privacy] = await Promise.all([
    readFile(new URL("app/layout.tsx", root), "utf8"),
    readFile(new URL("app/components/MicrosoftClarity.tsx", root), "utf8"),
    readFile(new URL("next.config.ts", root), "utf8"),
    readFile(new URL("app/privacy/page.tsx", root), "utf8"),
  ]);

  assert.match(layout, /<MicrosoftClarity\s*\/>/);
  assert.match(clarity, /y85hni5ik1/);
  assert.match(clarity, /"\/aiken-shashin-douga"/);
  assert.match(clarity, /"\/aiken-shashin-seiri"/);
  assert.match(clarity, /"\/film\/moka-demo"/);
  assert.doesNotMatch(clarity, /"\/studio",/);
  assert.doesNotMatch(clarity, /"\/story",/);
  assert.match(clarity, /window\.location\.reload\(\)/);
  assert.match(clarity, /window\.location\.assign\(url\.href\)/);
  assert.match(nextConfig, /https:\/\/\*\.clarity\.ms/);
  assert.match(nextConfig, /https:\/\/c\.bing\.com/);
  assert.match(privacy, /Microsoft/);
  assert.match(privacy, /申込フォーム、制作室、お客様専用サイト、チャットはClarityの記録対象外/);
});

test("emails customers only when an administrator sends a studio message", async () => {
  const { readFile } = await import("node:fs/promises");
  const [admin, studio, chat, route, notification, envExample] = await Promise.all([
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/studio/ChatWidget.tsx", root), "utf8"),
    readFile(new URL("app/api/admin/messages/route.ts", root), "utf8"),
    readFile(new URL("app/lib/email/messageNotification.ts", root), "utf8"),
    readFile(new URL(".env.example", root), "utf8"),
  ]);

  assert.ok(admin.includes('fetch("/api/admin/messages"'));
  assert.match(admin, /notifyReviewVideoPublished/);
  assert.match(admin, /確認映像を公開しました。制作室で映像をご確認ください/);
  assert.match(admin, /const notification = await notifyReviewVideoPublished\(order\.id\)/);
  assert.match(route, /admin_send_message/);
  assert.match(route, /sendCustomerMessageNotification/);
  assert.doesNotMatch(route, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(route, /userClient\.from\("orders"\)/);
  assert.match(route, /customerPath\(locale, "\/studio"\)/);
  assert.ok(route.includes("?order="));
  assert.ok(route.includes("#messages"));
  assert.match(admin, /admin-chat-panel/);
  assert.match(admin, /prepareCustomerInputMessage/);
  assert.match(admin, /value=\{messageDraft\}/);
  assert.match(notification, /内容はメールには記載していません/);
  assert.match(chat, /担当者からの確認やお願いはこちらに届きます/);
  assert.match(chat, /ご登録のメールアドレスにもお知らせします/);
  assert.match(chat, /<textarea[\s\S]*?ref=\{textareaRef\}[\s\S]*?required/);
  assert.match(chat, /disabled=\{sending\}/);
  assert.doesNotMatch(chat, /checked=\{open\}/);
  assert.match(chat, /className="chat-widget-close"[\s\S]*?onClick=\{\(event\) => \{[\s\S]*?event\.stopPropagation\(\);[\s\S]*?onOpenChange\(false\);/);
  assert.match(chat, /\{!open && \([\s\S]*?className="chat-widget-toggle"[\s\S]*?onClick=\{\(\) => onOpenChange\(true\)\}/);
  assert.doesNotMatch(chat, /onPointerDown=/);
  assert.doesNotMatch(chat, /onOpenChange\(\(current\) => !current\)/);
  assert.doesNotMatch(chat, /createPortal|mountedChatWidgets/);
  assert.doesNotMatch(chat, /useLayoutEffect|MutationObserver|activeInstance/);
  assert.doesNotMatch(studio, /<ChatWidget\s+key=\{order\.id\}/);
  assert.match(chat, /return widget;/);
  assert.doesNotMatch(chat, /composeRequest/);
  assert.doesNotMatch(studio, /photoChangeComposeRequest|photoProductionStarted/);
  assert.match(studio, /const optimisticId = `pending-\$\{crypto\.randomUUID\(\)\}`/);
  assert.match(studio, /setMessages\(\(current\) => \[\.\.\.current, optimisticMessage\]\)/);
  assert.match(studio, /current[\s\S]*?filter\(\(message\) => message\.order_id === orderId\)[\s\S]*?fetchedMessages\.forEach/);
  assert.match(studio, /message\.id !== optimisticId/);
  assert.match(studio, /STORY SOURCE REVIEWの承認前まで写真と文章を変更できます/);
  assert.match(studio, /担当者が写真変更を許可しました/);
  assert.doesNotMatch(studio, /写真の変更を相談する/);
  assert.doesNotMatch(chat, /disabled=\{!messageBody\.trim\(\)\}/);
  assert.doesNotMatch(notification, /p_body|messageBody/);
  assert.doesNotMatch(
    studio,
    /sendCustomerMessageNotification|\/api\/admin\/messages/,
  );
  assert.match(envExample, /RESEND_API_KEY=/);
  assert.match(envExample, /RESEND_FROM_EMAIL=/);
});

test("uses Stripe-hosted Checkout and only verified webhooks confirm payment", async () => {
  const { readFile } = await import("node:fs/promises");
  const [
    checkout,
    paymentRequest,
    webhook,
    migration,
    studio,
    admin,
    envExample,
    packageSource,
  ] = await Promise.all([
    readFile(new URL("app/api/payments/checkout/route.ts", root), "utf8"),
    readFile(
      new URL("app/api/admin/payment-request/route.ts", root),
      "utf8",
    ),
    readFile(new URL("app/api/webhooks/stripe/route.ts", root), "utf8"),
    readFile(
      new URL("supabase/migrations/202607300001_stripe_checkout.sql", root),
      "utf8",
    ),
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL(".env.example", root), "utf8"),
    readFile(new URL("package.json", root), "utf8"),
  ]);

  assert.match(checkout, /\.from\("orders"\)/);
  assert.match(checkout, /if \(!APPLICATIONS_OPEN\)/);
  assert.match(checkout, /applications_paused/);
  assert.match(paymentRequest, /if \(!APPLICATIONS_OPEN\)/);
  assert.match(paymentRequest, /applications_paused/);
  assert.match(checkout, /await userClient[\s\S]*?\.from\("orders"\)/);
  assert.match(checkout, /order_lookup_failed/);
  assert.match(checkout, /checkout_storage_unavailable/);
  assert.match(checkout, /unit_amount: order\.quoted_price/);
  assert.match(checkout, /payment_method_types: \["card"\]/);
  assert.match(checkout, /idempotencyKey: `wm-checkout-/);
  assert.match(checkout, /order\.payment_status !== "invoice_sent"/);
  assert.match(checkout, /existing\.status === "complete"/);
  assert.match(checkout, /processing: true/);
  assert.match(checkout, /session\.livemode !== expectedLivemode/);
  assert.doesNotMatch(checkout, /payload\.(amount|price)/);
  assert.match(webhook, /constructEvent\(rawBody, signature, webhookSecret\)/);
  assert.match(webhook, /event\.livemode !== expectedLivemode/);
  assert.doesNotMatch(webhook, /STRIPE_TEST_WEBHOOK_SECRET/);
  assert.match(webhook, /process_stripe_checkout_completed/);
  assert.match(webhook, /charge\.refunded/);
  assert.match(
    migration,
    /create table if not exists public\.stripe_checkout_sessions/,
  );
  assert.match(
    migration,
    /create unique index if not exists stripe_checkout_one_active_order_idx/,
  );
  assert.match(
    migration,
    /payment completion and refunds are managed by Stripe/,
  );
  assert.match(
    migration,
    /grant execute on function public\.process_stripe_checkout_completed/,
  );
  assert.match(studio, /カードで支払う/);
  assert.match(studio, /お支払いはStripeの決済画面で行われます/);
  assert.match(studio, /この注文を現在のアカウントで確認できませんでした/);
  assert.match(studio, /決済情報を準備できませんでした/);
  assert.doesNotMatch(studio, /Stripeで安全に支払う/);
  assert.match(admin, /お支払いをご案内/);
  assert.doesNotMatch(admin, /Stripe決済をご案内/);
  assert.match(admin, /\/api\/admin\/payment-request/);
  assert.match(envExample, /STRIPE_SECRET_KEY=/);
  assert.match(envExample, /STRIPE_WEBHOOK_SECRET=/);
  assert.match(envExample, /STRIPE_MODE=test/);
  assert.ok(JSON.parse(packageSource).dependencies.stripe);
});

test("includes the free LINE sticker benefit with separate consent and operator delivery", async () => {
  const { readFile } = await import("node:fs/promises");
  const [studio, panel, admin, pricing, styles, terms, migration] = await Promise.all([
    readFile(new URL("app/studio/StudioClient.tsx", root), "utf8"),
    readFile(new URL("app/studio/LineStickerPanel.tsx", root), "utf8"),
    readFile(new URL("app/admin/AdminStudio.tsx", root), "utf8"),
    readFile(new URL("app/components/LivePriceCard.tsx", root), "utf8"),
    readFile(new URL("app/globals.css", root), "utf8"),
    readFile(new URL("app/terms/page.tsx", root), "utf8"),
    readFile(
      new URL(
        "supabase/migrations/202608270001_line_sticker_service.sql",
        root,
      ),
      "utf8",
    ),
  ]);

  assert.match(studio, /<LineStickerPanel/);
  assert.match(panel, /通常 ¥1,480相当/);
  assert.match(panel, /追加料金なし/);
  assert.match(panel, /accept_line_sticker_consent/);
  assert.match(panel, /販売管理と売上はWAN MEMORYに帰属/);
  assert.match(panel, /スタンプ内容の変更・修正受付はありません/);
  assert.match(admin, /LINEスタンプ制作データをダウンロード/);
  assert.match(admin, /admin_register_line_sticker_delivery/);
  assert.match(admin, /admin_update_line_sticker_status/);
  assert.match(pricing, /うちの子LINEスタンプ8種類/);
  assert.match(pricing, /price-line-sticker-benefit/);
  assert.match(styles, /\.price-card \.price-line-sticker-benefit strong \{ font-size: 13px; font-weight: 800; \}/);
  assert.match(admin, /WAN MEMORY LINE STICKER PRODUCTION v3\.0/);
  assert.match(admin, /wan-memory-line-sticker-input-3\.0/);
  assert.match(admin, /reference_value_jpy: 1480/);
  assert.match(admin, /line-sticker-style-reference\.png/);
  assert.match(admin, /おはようわん/);
  assert.match(admin, /4_columns_x_2_rows/);
  assert.match(terms, /お客様への売上分配はありません/);
  assert.match(migration, /create table if not exists public\.line_sticker_deliveries/);
  assert.match(migration, /2026-08-27-line-sticker-v1/);
  assert.match(migration, /current LINE sticker consent required/);
  assert.match(migration, /line_sticker_preview/);
  assert.match(migration, /line_sticker_package/);
});
