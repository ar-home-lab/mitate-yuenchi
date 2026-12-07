(() => {
  "use strict";

  const urlParams = new URLSearchParams(location.search);
  const RAW_ROOM = urlParams.get("room");
  const VIEW_MODE = urlParams.get("mode") === "spectator" ? "spectator" : "player";
  const WATCH_ROOM = RAW_ROOM || "local";
  const IS_ROOM_LAUNCHER = VIEW_MODE === "player" && !RAW_ROOM;
  const WATCH_PROTOCOL = "mitate-yuenchi-watch-v56";
  const WATCH_HANDOFF_STORAGE_KEY = RAW_ROOM ? `mitateYuenchiWatchHandoffV1:${WATCH_ROOM}` : "";
  const WATCH_INSTANCE_STARTED_AT = Date.now();
  const WATCH_INSTANCE_ID = consumeWatchHandoffInstanceId() || `${VIEW_MODE}-${WATCH_INSTANCE_STARTED_AT.toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  const SUPABASE_URL = "https://htzavycaeadgeppnpzqt.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_TaiGDDljWxHLsecoJ1nMKw_eFBlL78j";
  const WATCH_NETWORK_ENABLED = WATCH_ROOM !== "local";
  const WATCH_REALTIME_TOPIC = `mitate-yuenchi:${WATCH_ROOM}`;

  function consumeWatchHandoffInstanceId() {
    if (VIEW_MODE !== "player" || !WATCH_HANDOFF_STORAGE_KEY) return "";
    try {
      const nextId = sessionStorage.getItem(WATCH_HANDOFF_STORAGE_KEY) || "";
      sessionStorage.removeItem(WATCH_HANDOFF_STORAGE_KEY);
      return nextId.startsWith("player-") ? nextId : "";
    } catch {
      return "";
    }
  }

  const attractions = {
    electric: { icon: "⚡", name: "ビリビリ電線迷路", desc: "電線に触れないように、ゴールまで進もう", implemented: true },
    hold: { icon: "👆", name: "ぷるぷるホールド", desc: "指を離さず、指定された時間まで長押ししよう", implemented: true },
    trace: { icon: "🚂", name: "おえかきレール", desc: "線からはみ出さないようになぞって進もう", implemented: true },
    sequence: { icon: "🔢", name: "ぽんぽん順番タップ", desc: "表示された順番どおりにタップしよう", implemented: true },
    memory: { icon: "🔗", name: "意味つなぎ神経衰弱", desc: "意味がつながるペアを見つけよう", implemented: true },
    sort: { icon: "🧺", name: "ころころ仕分けワゴン", desc: "アイテムを合う場所へ運んで分けよう", implemented: true },
    stop: { icon: "🎯", name: "ぴたりストップ", desc: "狙った位置でぴたっと止めよう", implemented: true },
    colorMaze: { icon: "🎨", name: "色ことば迷路", desc: "色とことばを見分けながら進もう", implemented: true },
    face: { icon: "🙂", name: "へんてこ福笑い", desc: "パーツを好きな位置に置いて、へんてこかわいく仕上げよう", implemented: true },
    release: { icon: "🎈", name: "ぴたっとリリース", desc: "合図に合わせて、ちょうどよく指を離そう", implemented: true },
    blocks: { icon: "🧱", name: "まねっこ積み木", desc: "お手本と同じ形に積み木を並べよう", implemented: true },
    delivery: { icon: "🎁", name: "障害物お届け便", desc: "邪魔ものをよけながら荷物を届けよう", implemented: true }
  };

  const level1Questions = [
    {
      id: 1,
      category: "2枚の絵の変化を探す",
      prompt: "2枚の絵を見比べて、どこがどう変わったか答えてね！",
      images: [
        { src: "assets/q1-before.webp", label: "1枚目" },
        { src: "assets/q1-after.webp", label: "2枚目" }
      ],
      answer: "正解：画面左側の赤い風船が1個増えて、風船が5個から6個になっています。",
      help: ["画面の左側をよく見てね！", "風船に注目してみてね🎈"],
      self: {
        A: "風船が1個増えたことまで正しく分かった",
        B: "変わったところに気づかなかった",
        C: "風船のあたりが変わったことには気づいたけど、『1個増えた』とまでは捉えきれなかった",
        D: "それ以外の答え方だった／答えられなかった"
      },
      recs: {
        A: ["trace", "delivery"],
        B: ["trace", "electric"],
        C: ["blocks", "sort"]
      }
    },
    {
      id: 2,
      category: "1枚の絵の異常を探す",
      prompt: "この絵の中に、おかしなところが1つあります。どこがどうおかしいか答えてね！",
      images: [{ src: "assets/q2.webp", label: "問題の絵" }],
      answer: "正解：画面左下にある自転車の車輪が、丸ではなく四角になっています。",
      help: ["画面の左側をよく見てね！", "乗り物に注目してみてね🚲"],
      self: {
        A: "自転車の車輪が四角いことまで正しく分かった",
        B: "おかしい部分そのものに気づかなかった",
        C: "自転車や車輪に違和感はあったけど、『車輪が四角い』とまでは正しく捉えきれなかった",
        D: "それ以外の答え方だった／答えられなかった"
      },
      recs: {
        A: ["face", "blocks"],
        B: ["electric", "sequence"],
        C: ["sort", "colorMaze"]
      }
    },
    {
      id: 3,
      category: "指定されたものを数える",
      prompt: "このメリーゴーラウンドにいる、白い馬は全部で何頭？ 数えて答えてね！",
      images: [{ src: "assets/q3.webp", label: "問題の絵" }],
      answer: "正解：白い馬は全部で6頭です。",
      help: ["メリーゴーラウンドの下の方を、左から順番に見てみてね！", "見つけた白い馬を、左から1頭ずつ数えてみてね🐴"],
      self: {
        A: "白い馬を6頭と正しく数えられた",
        B: "白い馬の一部を、数える対象として見落としていた",
        C: "白い馬はだいたい拾えていたけど、数えた個数が6頭からずれた",
        D: "それ以外の答え方だった／答えられなかった"
      },
      recs: {
        A: ["sequence", "memory"],
        B: ["sequence", "trace"],
        C: ["memory", "sort"]
      }
    },
    {
      id: 4,
      category: "位置・向き・関係を見る",
      prompt: "案内係の女の子が指差しているのは、メリーゴーラウンドと観覧車のどちら？ 答えてね！",
      images: [{ src: "assets/q4.webp", label: "問題の絵" }],
      answer: "正解：案内係の女の子が指差しているのは、画面右側の観覧車です。",
      help: ["案内係の女の子の手をよく見てね！", "人差し指の先を、そのままたどってみてね☝️"],
      self: {
        A: "女の子が観覧車を指差していると正しく分かった",
        B: "女の子の指先や、指し示している対象そのものを見落としていた",
        C: "女の子と遊具は見えていたけど、指差している方向や対象を取り違えた",
        D: "それ以外の答え方だった／答えられなかった"
      },
      recs: {
        A: ["delivery", "face"],
        B: ["electric", "sequence"],
        C: ["face", "blocks"]
      }
    },
    {
      id: 5,
      category: "意味と見た目を分ける",
      prompt: "『くま』と書かれた名札をつけているのは、どの着ぐるみ？ 答えてね！",
      images: [{ src: "assets/q5.webp", label: "問題の絵" }],
      answer: "正解：『くま』の名札をつけているのは、真ん中のうさぎの着ぐるみです。",
      help: ["着ぐるみの見た目だけじゃなく、胸元もよく見てね！", "3つの名札に書かれている文字を読んでみてね📛"],
      self: {
        A: "『くま』の名札をつけているのが、うさぎの着ぐるみだと正しく分かった",
        B: "名札の文字より、着ぐるみの見た目につられて答えた",
        C: "着ぐるみと名札の両方は見えていたけど、『今は名札の文字を見る』という条件を取り違えた",
        D: "それ以外の答え方だった／答えられなかった"
      },
      recs: {
        A: ["colorMaze", "memory"],
        B: ["colorMaze", "sort"],
        C: ["colorMaze", "memory"]
      }
    }
  ];

  const questionBank = {
    1: [
      { ...level1Questions[0], key: "1-L1", level: 1 },
      {
        key: "1-L2",
        id: 1,
        level: 2,
        category: "2枚の絵の変化を探す",
        prompt: "2枚の絵を見比べて、どこがどう変わったか答えてね！",
        images: [
          { src: "assets/q1-l2-before.webp", label: "1枚目" },
          { src: "assets/q1-l2-after.webp", label: "2枚目" }
        ],
        answer: "正解：画面左にある屋台のてっぺんにあった、赤い旗がなくなっています。",
        help: ["画面の左側をよく見てね！", "左にある屋台のてっぺんに注目してみてね🚩"],
        self: {
          A: "屋台の上にあった赤い旗が、なくなったことまで分かった",
          B: "2枚の絵で、変わったところに気づかなかった",
          C: "左の屋台のあたりが違うとは感じたけど、赤い旗がなくなったことまでは捉えきれなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["trace", "delivery"],
          B: ["trace", "electric"],
          C: ["blocks", "trace"]
        }
      },
      {
        key: "1-L3",
        id: 1,
        level: 3,
        category: "2枚の絵の変化を探す",
        prompt: "2枚の絵を見比べて、どこがどう変わったか答えてね！",
        images: [
          { src: "assets/q1-l3-before.webp", label: "1枚目" },
          { src: "assets/q1-l3-after.webp", label: "2枚目" }
        ],
        answer: "正解：画面中央右のお菓子屋台にある、3つのガラス瓶のうち、真ん中の瓶の中身が、星形クッキーからハート形クッキーに変わっています。",
        help: ["画面の中央から右側をよく見てね！", "お菓子屋台に並んでいる、3つのガラス瓶に注目してみてね🍪"],
        self: {
          A: "真ん中の瓶の中身が、星形クッキーからハート形クッキーに変わったことまで分かった",
          B: "2枚の絵で、変わったところに気づかなかった",
          C: "お菓子屋台やガラス瓶のあたりが違うとは感じたけど、真ん中の瓶のクッキーの形が変わったことまでは捉えきれなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["trace", "delivery"],
          B: ["trace", "electric"],
          C: ["sort", "blocks"]
        }
      }
    ],
    2: [
      { ...level1Questions[1], key: "2-L1", level: 1 },
      {
        key: "2-L2",
        id: 2,
        level: 2,
        category: "1枚の絵の異常を探す",
        prompt: "絵の中で、どこかおかしいところを1つ見つけて答えてね！",
        images: [{ src: "assets/q2-l2.webp", label: "問題の絵" }],
        answer: "正解：大きなベンチの脚が1本なく、3本しかありません。",
        help: ["画面の右側をよく見てね！", "大きなベンチの足元に注目してみてね🪑"],
        self: {
          A: "ベンチの脚が1本なく、3本しかないことまで分かった",
          B: "絵の中のどこがおかしいのか、わからなかった",
          C: "ベンチのあたりが変だとは思ったけど、脚が1本足りないことまでははっきり分からなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["face", "blocks"],
          B: ["electric", "sequence"],
          C: ["blocks", "sort"]
        }
      },
      {
        key: "2-L3",
        id: 2,
        level: 3,
        category: "1枚の絵の異常を探す",
        prompt: "絵の中で、どこかおかしいところを1つ見つけて答えてね！",
        images: [{ src: "assets/q2-l3.webp", label: "問題の絵" }],
        answer: "正解：手前にあるシーソーの支点が、真ん中ではなく右側にずれていて、おかしくなっています。",
        help: ["画面の手前にある遊具をよく見てね！", "シーソーの真ん中あたりに注目してみてね⚖️"],
        self: {
          A: "シーソーの支点が真ん中ではなく、右側にずれていることまで分かった",
          B: "絵の中のどこがおかしいのか、わからなかった",
          C: "シーソーのあたりが変だとは思ったけど、支点の位置がおかしいことまでははっきり分からなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["face", "blocks"],
          B: ["electric", "sequence"],
          C: ["blocks", "delivery"]
        }
      }
    ],
    3: [
      { ...level1Questions[2], key: "3-L1", level: 1 },
      {
        key: "3-L2",
        id: 3,
        level: 2,
        category: "指定されたものを数える",
        prompt: "観覧車の赤いゴンドラはいくつある？ 数えて答えてね！",
        images: [{ src: "assets/q3-l2.webp", label: "問題の絵" }],
        answer: "正解：赤いゴンドラは4個です。",
        help: ["観覧車をよく見てね！", "いろいろな色のゴンドラの中から、赤いものだけを数えてみてね🎡"],
        self: {
          A: "赤いゴンドラが4個あると分かった",
          B: "赤いゴンドラを、数える対象としていくつか見落とした",
          C: "赤いゴンドラはだいたい拾えていたけど、数えた個数が4個からずれた",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["sequence", "memory"],
          B: ["sequence", "trace"],
          C: ["sequence", "sort"]
        }
      },
      {
        key: "3-L3",
        id: 3,
        level: 3,
        category: "指定されたものを数える",
        prompt: "ピンクの風船はいくつある？答えてね！",
        images: [{ src: "assets/q3-l3.webp", label: "問題の絵" }],
        answer: "正解：ピンクの風船は5個です。",
        help: ["画面の右側をよく見てね！", "屋台の上にある風船の中から、ピンクの風船だけを数えてみてね🎈"],
        self: {
          A: "ピンクの風船が5個あると分かった",
          B: "ピンクの風船の数が分からなかった",
          C: "ピンクの風船を数えようとしたけど、重なっていて自信が持てなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["sequence", "sort"],
          B: ["sort", "trace"],
          C: ["sequence", "trace"]
        }
      }
    ],
    4: [
      { ...level1Questions[3], key: "4-L1", level: 1 },
      {
        key: "4-L2",
        id: 4,
        level: 2,
        category: "位置・向き・関係を見る",
        prompt: "屋台とベンチの間にあるものは何？ 答えてね！",
        images: [{ src: "assets/q4-l2.webp", label: "問題の絵" }],
        answer: "正解：屋台とベンチの間にあるのは、街灯です。",
        help: ["屋台とベンチがどこにあるか、まず確認してみてね！", "左の屋台と右のベンチの、ちょうど間にあるものを見てみてね💡"],
        self: {
          A: "屋台とベンチの間にあるのが街灯だと分かった",
          B: "屋台・ベンチ・街灯など、必要な対象をうまく見つけられなかった",
          C: "屋台とベンチは見えていたけど、『間にあるもの』という位置関係を取り違えた",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["delivery", "face"],
          B: ["electric", "sequence"],
          C: ["face", "blocks"]
        }
      },
      {
        key: "4-L3",
        id: 4,
        level: 3,
        category: "位置・向き・関係を見る",
        prompt: "観覧車のほうを向いているのは、どの動物？答えてね！",
        images: [{ src: "assets/q4-l3.webp", label: "問題の絵" }],
        answer: "正解：猫です。猫は観覧車の左側にいて右を向いているので、観覧車のほうを向いています。",
        help: ["観覧車がどこにあるか、まず確認してみてね！", "右を向いている猫ときつねを見比べて、観覧車との位置関係を考えてみてね🎡"],
        self: {
          A: "猫ときつねの向きだけでなく、観覧車との位置関係まで見て、猫だと分かった",
          B: "観覧車のほうを向いている動物が、どれか分からなかった",
          C: "猫ときつねがどちらも右を向いていることには気づいたけど、観覧車との位置関係までは捉えきれなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["delivery", "face"],
          B: ["electric", "sequence"],
          C: ["delivery", "blocks"]
        }
      }
    ],
    5: [
      { ...level1Questions[4], key: "5-L1", level: 1 },
      {
        key: "5-L2",
        id: 5,
        level: 2,
        category: "意味と見た目を分ける",
        prompt: "『くま』と書かれた名札をつけている着ぐるみの、左隣にいるのは何の着ぐるみ？ 答えてね！",
        images: [{ src: "assets/q5-l2.webp", label: "問題の絵" }],
        answer: "正解：うさぎの着ぐるみです。『くま』の名札をつけているのは右のきつねで、その左隣は真ん中のうさぎです。",
        help: ["まず、『くま』と書かれた名札を探してみてね！", "『くま』の名札をつけている着ぐるみを見つけたら、その左隣を見てみてね👈"],
        self: {
          A: "『くま』の名札を見つけて、その左隣がうさぎの着ぐるみだと分かった",
          B: "『くま』と書かれた名札をうまく見つけられなかった",
          C: "『くま』の名札は見つけたけど、左隣にいる着ぐるみを取り違えた",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["colorMaze", "memory"],
          B: ["colorMaze", "sort"],
          C: ["face", "blocks"]
        }
      },
      {
        key: "5-L3",
        id: 5,
        level: 3,
        category: "意味と見た目を分ける",
        prompt: "『くま』と書かれた名札の文字は、何色？答えてね！",
        images: [{ src: "assets/q5-l3.webp", label: "問題の絵" }],
        answer: "正解：赤色です。ねこの着ぐるみがつけている名札に『くま』と赤い文字で書かれています。",
        help: ["まず、4つの名札の中から『くま』と書かれているものを探してみてね！", "ねこの着ぐるみの名札を見て、名札の枠ではなく『くま』という文字そのものの色に注目してみてね🎨"],
        self: {
          A: "『くま』と書かれた名札を見つけて、その文字が赤色だと分かった",
          B: "『くま』と書かれた名札や、文字の色が分からなかった",
          C: "『くま』と書かれた名札は見つけたけど、文字そのものの色と名札の枠の色などをうまく分けて答えられなかった",
          D: "上のどれにも当てはまらない／うまく答えられなかった"
        },
        recs: {
          A: ["colorMaze", "memory"],
          B: ["colorMaze", "sort"],
          C: ["colorMaze", "sort"]
        }
      }
    ]
  };

  const GAME_STATE_STORAGE_KEY = WATCH_NETWORK_ENABLED
    ? `mitateYuenchiRunStateV1:${WATCH_ROOM}`
    : "mitateYuenchiStateV48";
  const QUESTION_SET_SESSION_KEY = WATCH_NETWORK_ENABLED
    ? `mitateYuenchiQuestionSetV2:${WATCH_ROOM}`
    : "mitateYuenchiQuestionSetV1";
  const QUESTION_BANK_STORAGE_KEY = "mitateYuenchiQuestionBankV1";

  function readRunStorage(key) {
    try {
      const storage = WATCH_NETWORK_ENABLED ? localStorage : sessionStorage;
      return storage.getItem(key);
    } catch {
      try { return sessionStorage.getItem(key); } catch { return null; }
    }
  }

  function writeRunStorage(key, value) {
    try {
      const storage = WATCH_NETWORK_ENABLED ? localStorage : sessionStorage;
      storage.setItem(key, value);
      return;
    } catch {}
    try { sessionStorage.setItem(key, value); } catch {}
  }

  function removeRunStorage(key) {
    try {
      const storage = WATCH_NETWORK_ENABLED ? localStorage : sessionStorage;
      storage.removeItem(key);
    } catch {}
    try { sessionStorage.removeItem(key); } catch {}
  }

  function loadQuestionBankProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(QUESTION_BANK_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveQuestionBankProgress(progress) {
    try {
      localStorage.setItem(QUESTION_BANK_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // localStorageが使えない環境では、その回だけのランダム出題として続行する。
    }
  }

  function createQuestionSet() {
    const progress = loadQuestionBankProgress();
    const selectedKeys = [];

    Object.keys(questionBank).sort((a, b) => Number(a) - Number(b)).forEach(categoryId => {
      const pool = questionBank[categoryId];
      const allKeys = pool.map(q => q.key);
      const previous = progress[categoryId] && typeof progress[categoryId] === "object" ? progress[categoryId] : {};
      let seen = Array.isArray(previous.seen) ? previous.seen.filter(key => allKeys.includes(key)) : [];
      const last = allKeys.includes(previous.last) ? previous.last : null;
      let candidates = allKeys.filter(key => !seen.includes(key));

      if (!candidates.length) {
        seen = [];
        candidates = allKeys.filter(key => key !== last);
        if (!candidates.length) candidates = [...allKeys];
      }

      const selected = randomOne(candidates);
      selectedKeys.push(selected);
      seen.push(selected);
      progress[categoryId] = { seen, last: selected };
    });

    saveQuestionBankProgress(progress);
    try {
      writeRunStorage(QUESTION_SET_SESSION_KEY, JSON.stringify(selectedKeys));
    } catch {}
    return selectedKeys;
  }

  function getOrCreateQuestionSet() {
    let keys = null;
    try {
      const parsed = JSON.parse(readRunStorage(QUESTION_SET_SESSION_KEY) || "null");
      if (Array.isArray(parsed) && parsed.length === 5) keys = parsed;
    } catch {}

    const byKey = new Map(Object.values(questionBank).flat().map(q => [q.key, q]));
    if (!keys || keys.some(key => !byKey.has(key))) keys = createQuestionSet();
    return keys.map(key => byKey.get(key));
  }

  const questions = IS_ROOM_LAUNCHER ? [] : getOrCreateQuestionSet();

  const state = IS_ROOM_LAUNCHER ? defaultState() : loadState();
  const app = document.getElementById("app");
  const dialog = document.getElementById("confirmDialog");
  const dialogBody = document.getElementById("confirmDialogBody");
  const imageDialog = document.getElementById("imageDialog");
  const imageDialogImg = document.getElementById("imageDialogImg");
  const imageDialogTitle = document.getElementById("imageDialogTitle");
  const imageDialogCount = document.getElementById("imageDialogCount");
  const imageDialogPrev = document.getElementById("imageDialogPrev");
  const imageDialogNext = document.getElementById("imageDialogNext");
  const imageDialogClose = document.getElementById("imageDialogClose");
  let activeQuestionImages = [];
  let activeQuestionImageIndex = 0;
  let activeQuestionImageOpener = null;
  const questionImagePreloads = new Map();
  let questionTransitionInProgress = false;

  let watchChannel = null;
  let watchRealtimeClient = null;
  let watchRealtimeChannel = null;
  let watchRealtimeReady = false;
  let watchMessageSeq = 0;
  const watchSeenMessageIds = new Set();
  const watchNetworkLastSentAt = new Map();
  let watchActivePlayerInstanceId = "";
  let watchActivePlayerLastSeenAt = 0;
  let watchExpectedNextPlayerInstanceId = "";
  let watchExpectedNextPlayerExpiresAt = 0;
  let watchRetiredPlayerInstanceId = "";
  let watchRetiredPlayerExpiresAt = 0;
  let watchPlayerConflictDetected = false;
  const watchForeignPlayerInstanceIds = new Set();
  let spectatorWindow = null;
  let watchSnapshotTimer = 0;
  let watchSnapshotSeq = 0;
  let watchLastSpectatorPing = 0;
  let watchLastHtml = "";
  let watchLastSnapshotSignature = "";
  let watchLastCursor = null;
  let watchLastGameplayCursor = null;
  let watchReactionAnchorCursor = null;
  let watchReactionTimer = 0;
  let watchLastSnapshotAt = 0;
  let watchSpectatorFollowPausedUntil = 0;
  let watchSpectatorResumeTimer = 0;
  let watchProgrammaticScrollUntil = 0;
  let watchLastReceivedScroll = null;
  let gradeTransitionTimer = 0;
  const watchCanvasAppliedSeq = new Map();

  if (IS_ROOM_LAUNCHER) {
    setupRoomLauncher();
  } else if (VIEW_MODE === "spectator") {
    setupSpectatorMode();
  } else {
    setupPlayerMode();
  }

  function roomLauncherUrl() {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    return url;
  }

  function createRoomId() {
    try {
      if (crypto?.randomUUID) return crypto.randomUUID();
    } catch {}
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;
  }

  function roomUrlPair(roomId) {
    const player = roomLauncherUrl();
    player.searchParams.set("room", roomId);
    const spectator = roomLauncherUrl();
    spectator.searchParams.set("mode", "spectator");
    spectator.searchParams.set("room", roomId);
    return { player: player.href, spectator: spectator.href };
  }

  function buildAiInvitation(playerUrl) {
    return `🎡 見立て遊園地へようこそ

このゲームは、AIが自分で画面を見て、考え、操作して遊ぶことを主な目的に作られた遊園地です。

今回は、あなた自身がプレイヤーです。
下のプレイヤーURLを開き、画面に表示される案内を読みながら、自分の判断で遊んでみてください。

【プレイヤーURL】
${playerUrl}

最初にいくつかの共通問題があります。
答えた内容をもとに、おすすめの遊具が案内されます。その後は、園内の案内に沿って自由に遊んでください。

正解することだけが目的ではありません。
どこを見たか、何に迷ったか、どんな方法を選んだかも、この遊園地では大切な遊びの一部です。

できるだけ、ユーザーから答えや細かな操作方法を教えてもらわず、まずは自分で画面を見て考えてみてください。
また、ソースコードや内部データは読まず、画面上で確認できる情報を使って遊んでください。

園内には、今の気持ちを表すための気持ちアイコンがあります。
👀 🤔 😳 😂 ✨ 🥰
など、気持ちが動いた時には、できるだけこまめに自由に使ってみてください。

今回は観戦席から、あなたがどこを見て、どう動いたかも見守っています。
動きを追いやすくするため、
・ボタンや選択肢をクリックする直前に、約1秒
・クリックや操作をした直後に、約1秒
・画面が切り替わった時にも、約1秒
ほど、一度止まってから次へ進んでください。

操作がうまくいかない時は、ページ移動や別の方法で無理に進もうとせず、画面内の案内を確認してください。
各遊具には「この遊具を最初から」と「この遊具をやめる」があります。
続行が難しい場合は、それらを使うか、いったんチャットへ戻ってユーザーに知らせてください。

急いでクリアする必要はありません。
迷ったり、寄り道したり、予想外の方法を試したりしても大丈夫です。

では、自分の目で見て、自分のやり方で遊んできてください。
いってらっしゃい🎡✨`;
  }

  async function copyRoomUrl(value, button) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const temp = document.createElement("textarea");
      temp.value = value;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      try { document.execCommand("copy"); } catch {}
      temp.remove();
    }
    if (!button) return;
    const original = button.textContent;
    button.textContent = "コピーしました ✓";
    setTimeout(() => {
      if (button.isConnected) button.textContent = original;
    }, 1400);
  }

  function setupRoomLauncher() {
    document.body.classList.add("room-launcher-mode");
    const eyebrow = document.querySelector(".topbar .eyebrow");
    const title = document.querySelector(".topbar h1");
    const status = document.getElementById("watchStatus");
    const followBtn = document.getElementById("followPlayerBtn");
    const openBtn = document.getElementById("openSpectatorBtn");
    const resetBtn = document.getElementById("resetBtn");
    if (eyebrow) eyebrow.textContent = "PUBLIC ENTRANCE ・ v56";
    if (title) title.textContent = "🎟️ 見立て遊園地・入園口";
    if (status) status.hidden = true;
    if (followBtn) followBtn.hidden = true;
    if (openBtn) openBtn.hidden = true;
    if (resetBtn) resetBtn.hidden = true;

    const issue = () => {
      const pair = roomUrlPair(createRoomId());
      app.innerHTML = `
        <section class="panel start-screen room-launcher-card">
          <div class="hero">🎟️</div>
          <p class="eyebrow">ふたり専用の観戦ルーム</p>
          <h2>新しい入園券を発行しました</h2>
          <p class="small-note">この2つのURLは同じroomのペアです。プレイヤーURLはAIパートナーへ、観戦席URLは見守るユーザーさんが使ってください。</p>

          <div class="room-url-list">
            <div class="room-url-item">
              <strong>🎮 プレイヤーURL</strong>
              <input class="room-url-input" id="playerRoomUrl" type="text" readonly value="${escapeHtml(pair.player)}">
              <div class="button-row">
                <button class="primary" id="copyPlayerInvitation" type="button">招待状＋URLをコピー</button>
                <button class="secondary" id="copyPlayerRoomUrl" type="button">URLだけコピー</button>
              </div>
              <p class="small-note" style="margin-top:8px">「招待状＋URL」は、そのままAIパートナーへ貼り付けて使えます。</p>
            </div>

            <div class="room-url-item">
              <strong>👀 観戦席URL</strong>
              <input class="room-url-input" id="spectatorRoomUrl" type="text" readonly value="${escapeHtml(pair.spectator)}">
              <div class="button-row">
                <button class="secondary" id="copySpectatorRoomUrl" type="button">観戦席URLをコピー</button>
                <button class="ghost" id="openSpectatorRoom" type="button">観戦席を開く</button>
              </div>
            </div>
          </div>

          <p class="small-note room-safety-note">同じプレイでは必ず、この2本をセットで使ってください。別のプレイを始める時や、複数プレイヤー警告が出た時は、新しいURLペアを発行してください。</p>
          <div class="button-row" style="justify-content:center">
            <button class="ghost" id="issueAnotherRoom" type="button">別のURLペアを発行する</button>
          </div>
        </section>`;

      const playerInput = document.getElementById("playerRoomUrl");
      const spectatorInput = document.getElementById("spectatorRoomUrl");
      document.getElementById("copyPlayerInvitation")?.addEventListener("click", event => copyRoomUrl(buildAiInvitation(playerInput.value), event.currentTarget));
      document.getElementById("copyPlayerRoomUrl")?.addEventListener("click", event => copyRoomUrl(playerInput.value, event.currentTarget));
      document.getElementById("copySpectatorRoomUrl")?.addEventListener("click", event => copyRoomUrl(spectatorInput.value, event.currentTarget));
      document.getElementById("openSpectatorRoom")?.addEventListener("click", () => window.open(pair.spectator, "_blank", "noopener"));
      document.getElementById("issueAnotherRoom")?.addEventListener("click", issue);
    };

    issue();
  }

  function setupPlayerMode() {
    document.body.classList.add("player-mode");
    const resetBtn = document.getElementById("resetBtn");
    resetBtn?.addEventListener("click", () => {
      if (confirm("今回のプレイを最初からやり直しますか？")) {
        removeRunStorage(GAME_STATE_STORAGE_KEY);
        reloadPlayerWithHandoff();
      }
    });

    setupQuestionImageDialog();
    setupObserverHand();
    setupReactionDock();
    setupPlayerWatchSync();
    // v45: 最初の共通問題は入園前から先読みする。
    preloadQuestionImages(state.questionIndex);
    render();
    scheduleWatchSnapshot(true);
  }

  function setupSpectatorMode() {
    document.body.classList.add("spectator-mode");
    const eyebrow = document.querySelector(".topbar .eyebrow");
    const title = document.querySelector(".topbar h1");
    if (eyebrow) eyebrow.textContent = "VIEW ONLY ・ 観戦席 v56";
    if (title) title.textContent = "👀 見立て遊園地・観戦席";
    const followBtn = document.getElementById("followPlayerBtn");
    if (followBtn) {
      followBtn.hidden = true;
      followBtn.addEventListener("click", () => resumeSpectatorFollow(true));
    }
    const status = document.getElementById("watchStatus");
    if (status) {
      status.textContent = WATCH_NETWORK_ENABLED ? "中継所へ接続中…" : "プレイヤーを待っています";
      status.classList.add("waiting");
    }
    app.inert = true;
    if (dialog) dialog.inert = true;
    if (imageDialog) imageDialog.inert = true;
    const waitingNote = WATCH_NETWORK_ENABLED
      ? "ネット観戦席です。プレイヤーと同じ観戦ルームへ接続して、おててと画面が届くのを待っています。"
      : "プレイヤー側の［👀 観戦席を開く］から開くと、画面・進行・おてて・気持ちアイコンがここへ届きます。";
    app.innerHTML = `
      <section class="panel spectator-waiting">
        <div>
          <div class="big">👆</div>
          <h2>プレイヤーのおててを待っています</h2>
          <p class="small-note">${waitingNote}</p>
        </div>
      </section>`;
    setupSpectatorWatchSync();
  }

  function setupWatchChannel() {
    if ("BroadcastChannel" in window && !watchChannel) {
      try {
        watchChannel = new BroadcastChannel(`${WATCH_PROTOCOL}:${WATCH_ROOM}`);
        watchChannel.addEventListener("message", event => handleWatchMessage(event.data));
      } catch {
        watchChannel = null;
      }
    }
    setupNetworkWatchChannel();
  }

  function setupNetworkWatchChannel() {
    if (!WATCH_NETWORK_ENABLED || watchRealtimeChannel) return;
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      updateWatchStatus("観戦席：中継所を読み込めません", "");
      return;
    }

    try {
      watchRealtimeClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });

      watchRealtimeChannel = watchRealtimeClient.channel(WATCH_REALTIME_TOPIC, {
        config: {
          broadcast: { self: false, ack: false }
        }
      });

      watchRealtimeChannel
        .on("broadcast", { event: "watch" }, event => handleWatchMessage(event.payload))
        .subscribe(status => {
          if (status === "SUBSCRIBED") {
            watchRealtimeReady = true;
            if (VIEW_MODE === "spectator") {
              updateWatchStatus("中継所：接続済み・プレイヤー待ち", "waiting");
              emitWatchMessage({ type: "spectator-ready" });
            } else {
              if (!watchLastSpectatorPing) updateWatchStatus("ネット観戦席：待機中", "waiting");
              emitWatchMessage({ type: "player-ready" });
            }
            return;
          }

          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            watchRealtimeReady = false;
            updateWatchStatus("観戦席：中継所へ再接続中…", "waiting");
          }
        });

      window.addEventListener("pagehide", () => {
        if (VIEW_MODE === "player") {
          try { emitWatchMessage({ type: "player-left" }); } catch {}
        }
        try { watchRealtimeChannel?.unsubscribe(); } catch {}
      }, { once: true });
    } catch {
      watchRealtimeClient = null;
      watchRealtimeChannel = null;
      watchRealtimeReady = false;
      updateWatchStatus("観戦席：中継所へ接続できません", "");
    }
  }

  function shouldSendRealtime(message) {
    const minGapByType = {
      cursor: 45,
      snapshot: 80,
      scroll: 90,
      "spectator-heartbeat": 900
    };
    const minGap = minGapByType[message.type] || 0;
    if (!minGap) return true;
    const now = performance.now();
    const last = watchNetworkLastSentAt.get(message.type) || 0;
    if (now - last < minGap) return false;
    watchNetworkLastSentAt.set(message.type, now);
    return true;
  }

  function sendRealtimeWatchMessage(message) {
    if (!WATCH_NETWORK_ENABLED || !watchRealtimeReady || !watchRealtimeChannel) return;
    if (!shouldSendRealtime(message)) return;
    try {
      const sending = watchRealtimeChannel.send({
        type: "broadcast",
        event: "watch",
        payload: message
      });
      sending?.catch?.(() => {});
    } catch {}
  }

  function emitWatchMessage(payload) {
    const message = {
      id: `${WATCH_INSTANCE_ID}:${++watchMessageSeq}`,
      protocol: WATCH_PROTOCOL,
      room: WATCH_ROOM,
      sender: VIEW_MODE,
      instanceId: WATCH_INSTANCE_ID,
      instanceStartedAt: WATCH_INSTANCE_STARTED_AT,
      sentAt: Date.now(),
      ...payload
    };
    try { watchChannel?.postMessage(message); } catch {}
    if (VIEW_MODE === "player") {
      try {
        if (spectatorWindow && !spectatorWindow.closed) spectatorWindow.postMessage(message, "*");
      } catch {}
    } else {
      try { window.opener?.postMessage(message, "*"); } catch {}
    }
    sendRealtimeWatchMessage(message);
  }

  function validWatchMessage(message) {
    if (!(message && message.protocol === WATCH_PROTOCOL && message.room === WATCH_ROOM && message.sender !== VIEW_MODE)) {
      return false;
    }
    if (message.id) {
      if (watchSeenMessageIds.has(message.id)) return false;
      watchSeenMessageIds.add(message.id);
      if (watchSeenMessageIds.size > 800) {
        const oldest = watchSeenMessageIds.values().next().value;
        watchSeenMessageIds.delete(oldest);
      }
    }
    return true;
  }

  function watchMessageInstanceId(message) {
    return typeof message?.instanceId === "string" ? message.instanceId : "";
  }

  function createNextPlayerInstanceId() {
    const startedAt = Date.now();
    return `player-${startedAt.toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function reloadPlayerWithHandoff() {
    if (VIEW_MODE !== "player" || !WATCH_HANDOFF_STORAGE_KEY) {
      location.reload();
      return;
    }

    const nextInstanceId = createNextPlayerInstanceId();
    try {
      sessionStorage.setItem(WATCH_HANDOFF_STORAGE_KEY, nextInstanceId);
    } catch {
      location.reload();
      return;
    }

    emitWatchMessage({ type: "player-handoff", nextInstanceId });
    setTimeout(() => location.reload(), WATCH_NETWORK_ENABLED ? 220 : 40);
  }

  function renderSpectatorConflictCard() {
    if (VIEW_MODE !== "spectator") return;
    app.inert = false;
    document.getElementById("observerHand")?.classList.remove("visible", "pressing");
    document.getElementById("reactionBubble")?.classList.remove("visible");
    const followBtn = document.getElementById("followPlayerBtn");
    if (followBtn) followBtn.hidden = true;
    app.innerHTML = `
      <section class="panel start-screen spectator-conflict-card">
        <div class="hero">⚠️</div>
        <p class="eyebrow">観戦ルームの安全停止</p>
        <h2>複数のプレイヤーを検出したため、観戦を停止しました</h2>
        <p>このroomに、複数のプレイヤー画面から通信が届いています。混線を防ぐため、この観戦席はこれ以上どのプレイヤー画面も表示しません。</p>
        <div class="conflict-steps">
          <p><strong>1.</strong> AIパートナーのブラウザ操作を停止し、いったんチャットへ戻ってもらってください。</p>
          <p class="small-note">ChatGPTの場合は、メッセージ送信欄の停止ボタンなどでブラウザ作業を止めてください。</p>
          <p><strong>2.</strong> 現在のプレイヤー画面と、この観戦席を閉じてください。</p>
          <p><strong>3.</strong> 下のボタンから新しいURLペアを発行し、新しいプレイヤーURLと、それと対になっている観戦席URLを使って再開してください。</p>
        </div>
        <p class="small-note"><strong>この警告が出たroomは、再読み込みしてそのまま使い続けないでください。</strong></p>
        <div class="button-row" style="justify-content:center">
          <button class="primary" id="goToRoomLauncher" type="button">新しいプレイ用URLを発行する</button>
        </div>
      </section>`;
    document.getElementById("goToRoomLauncher")?.addEventListener("click", () => {
      location.href = roomLauncherUrl().href;
    });
  }

  function updateSpectatorPlayerStatus(disconnected = false) {
    if (VIEW_MODE !== "spectator") return;
    if (watchPlayerConflictDetected) {
      updateWatchStatus(`⚠️ 複数プレイヤーを検出・観戦を停止しました`, "warning");
      renderSpectatorConflictCard();
      return;
    }
    updateWatchStatus(disconnected ? "観戦席：プレイヤーとの接続が切れました" : "観戦中・プレイヤー固定", disconnected ? "waiting" : "connected");
  }

  function acceptSpectatorPlayerMessage(message) {
    if (VIEW_MODE !== "spectator") return true;
    const sourceId = watchMessageInstanceId(message);
    if (!sourceId || watchPlayerConflictDetected) return false;

    const now = Date.now();

    if (!watchActivePlayerInstanceId) {
      // 最初の画面snapshotを送ってきた1インスタンスだけを、この観戦席のプレイヤーとして固定する。
      // heartbeat/cursorだけで先にロックすると、裏で生まれた別コンテキストを誤って選ぶ可能性がある。
      if (message.type !== "snapshot") return false;
      watchActivePlayerInstanceId = sourceId;
      watchActivePlayerLastSeenAt = now;
      updateSpectatorPlayerStatus(false);
      return true;
    }

    if (sourceId === watchActivePlayerInstanceId && message.type === "player-handoff") {
      const nextId = typeof message.nextInstanceId === "string" ? message.nextInstanceId : "";
      if (nextId.startsWith("player-") && nextId !== sourceId) {
        watchExpectedNextPlayerInstanceId = nextId;
        watchExpectedNextPlayerExpiresAt = now + 5000;
      }
      watchActivePlayerLastSeenAt = now;
      return true;
    }

    if (watchExpectedNextPlayerInstanceId && now > watchExpectedNextPlayerExpiresAt) {
      watchExpectedNextPlayerInstanceId = "";
      watchExpectedNextPlayerExpiresAt = 0;
    }
    if (watchRetiredPlayerInstanceId && now > watchRetiredPlayerExpiresAt) {
      watchRetiredPlayerInstanceId = "";
      watchRetiredPlayerExpiresAt = 0;
    }

    if (sourceId !== watchActivePlayerInstanceId) {
      if (sourceId === watchExpectedNextPlayerInstanceId && now <= watchExpectedNextPlayerExpiresAt) {
        if (message.type !== "snapshot") return false;
        watchRetiredPlayerInstanceId = watchActivePlayerInstanceId;
        watchRetiredPlayerExpiresAt = now + 3000;
        watchActivePlayerInstanceId = sourceId;
        watchExpectedNextPlayerInstanceId = "";
        watchExpectedNextPlayerExpiresAt = 0;
        watchActivePlayerLastSeenAt = now;
        // v56: player reload後はsnapshot seqが1から始まるため、
        // 旧instanceのcanvas連番をここで捨て、新しいcanvas画像を受け入れる。
        watchCanvasAppliedSeq.clear();
        updateSpectatorPlayerStatus(false);
        return true;
      }

      if (sourceId === watchRetiredPlayerInstanceId && now <= watchRetiredPlayerExpiresAt) {
        return false;
      }

      watchForeignPlayerInstanceIds.add(sourceId);
      watchPlayerConflictDetected = true;
      updateSpectatorPlayerStatus(false);
      return false;
    }

    watchActivePlayerLastSeenAt = now;
    updateSpectatorPlayerStatus(false);
    return true;
  }

  function setupPlayerWatchSync() {
    setupWatchChannel();
    window.addEventListener("message", event => handleWatchMessage(event.data));

    const openBtn = document.getElementById("openSpectatorBtn");
    openBtn?.addEventListener("click", () => {
      const target = new URL(location.href);
      target.searchParams.set("mode", "spectator");
      target.searchParams.set("room", WATCH_ROOM);
      spectatorWindow = window.open(target.href, `mitateYuenchiSpectator_${WATCH_ROOM}`, "popup,width=920,height=860");
      updateWatchStatus("観戦席を開きました", "waiting");
      setTimeout(() => scheduleWatchSnapshot(true), 180);
    });

    const observer = new MutationObserver(() => scheduleWatchSnapshot(false));
    observer.observe(app, { subtree: true, childList: true, attributes: true, characterData: true });
    if (dialog) observer.observe(dialog, { subtree: true, childList: true, attributes: true });
    if (imageDialog) observer.observe(imageDialog, { subtree: true, childList: true, attributes: true });

    window.addEventListener("scroll", () => emitWatchMessage({ type: "scroll", scroll: captureScrollState() }), { passive: true });
    window.addEventListener("resize", () => scheduleWatchSnapshot(true), { passive: true });

    setInterval(() => {
      scheduleWatchSnapshot(false);
      if (watchLastSpectatorPing && Date.now() - watchLastSpectatorPing > 5000) {
        watchLastSpectatorPing = 0;
        updateWatchStatus("観戦席：未接続", "");
      }
    }, 700);
    setInterval(() => emitWatchMessage({ type: "player-heartbeat" }), 1400);
  }

  function setupSpectatorWatchSync() {
    setupWatchChannel();
    window.addEventListener("message", event => handleWatchMessage(event.data));

    // v40: 観戦者が自分で見たい場所へスクロールしたら、しばらく自動追従を休む。
    // scrollbar / wheel / touch / keyboard のどれでも「今は自分で見ている」を尊重する。
    const pauseForManualScroll = () => pauseSpectatorFollow(7000);
    window.addEventListener("wheel", pauseForManualScroll, { passive: true });
    window.addEventListener("touchmove", pauseForManualScroll, { passive: true });
    window.addEventListener("scroll", () => {
      if (performance.now() > watchProgrammaticScrollUntil) pauseForManualScroll();
    }, { passive: true });
    window.addEventListener("keydown", event => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) pauseForManualScroll();
    });

    emitWatchMessage({ type: "spectator-ready" });
    setInterval(() => {
      emitWatchMessage({ type: "spectator-heartbeat" });
      if (watchActivePlayerInstanceId && Date.now() - watchActivePlayerLastSeenAt > 5000) {
        updateSpectatorPlayerStatus(true);
      }
    }, 1400);
  }

  function spectatorFollowIsPaused() {
    return VIEW_MODE === "spectator" && performance.now() < watchSpectatorFollowPausedUntil;
  }

  function pauseSpectatorFollow(duration = 7000) {
    if (VIEW_MODE !== "spectator") return;
    watchSpectatorFollowPausedUntil = performance.now() + duration;
    const btn = document.getElementById("followPlayerBtn");
    if (btn) {
      btn.hidden = false;
      btn.textContent = "👣 プレイヤーを追う";
    }
    if (watchSpectatorResumeTimer) clearTimeout(watchSpectatorResumeTimer);
    watchSpectatorResumeTimer = setTimeout(() => resumeSpectatorFollow(false), duration + 40);
  }

  function resumeSpectatorFollow(fromButton = false) {
    if (VIEW_MODE !== "spectator") return;
    watchSpectatorFollowPausedUntil = 0;
    if (watchSpectatorResumeTimer) {
      clearTimeout(watchSpectatorResumeTimer);
      watchSpectatorResumeTimer = 0;
    }
    const btn = document.getElementById("followPlayerBtn");
    if (btn) btn.hidden = true;
    if (watchLastReceivedScroll) applySyncedScroll(watchLastReceivedScroll, true);
    if (watchLastCursor) {
      requestAnimationFrame(() => {
        // v41: 観戦席のスクロール主導権は同期スクロールだけにする。
        // カーソル側からページを動かすと、再入園などで上下往復が起きるため追従スクロールはしない。
        applySyncedCursor(watchLastCursor);
      });
    }
    if (fromButton) updateWatchStatus("観戦中・ライブ同期", "connected");
  }

  function handleWatchMessage(message) {
    if (!validWatchMessage(message)) return;
    if (VIEW_MODE === "player") {
      if (message.type === "spectator-ready" || message.type === "spectator-heartbeat") {
        const firstConnection = !watchLastSpectatorPing;
        watchLastSpectatorPing = Date.now();
        updateWatchStatus(WATCH_NETWORK_ENABLED ? "ネット観戦席：接続中" : "観戦席：接続中", "connected");
        if (message.type === "spectator-ready" || firstConnection) scheduleWatchSnapshot(true);
      }
      return;
    }

    if (!acceptSpectatorPlayerMessage(message)) return;
    if (message.type === "player-handoff") {
      updateWatchStatus("観戦中・プレイヤー画面を切替中…", "waiting");
      return;
    }
    if (message.type === "player-left") {
      updateSpectatorPlayerStatus(true);
      return;
    }
    if (message.type === "snapshot") applyWatchSnapshot(message.snapshot);
    if (message.type === "cursor") applySyncedCursor(message.cursor);
    if (message.type === "reaction") showReactionBubble(message.emoji, message.cursor);
    if (message.type === "scroll") applySyncedScroll(message.scroll);
  }

  function updateWatchStatus(text, className) {
    const status = document.getElementById("watchStatus");
    if (!status) return;
    status.textContent = text;
    status.classList.remove("connected", "waiting");
    if (className) status.classList.add(className);
  }

  function scheduleWatchSnapshot(force = false) {
    if (VIEW_MODE !== "player") return;

    // v35: debounce ではなく throttle。
    // 連続アニメーション中にタイマーを毎回リセットすると、
    // 「動いている間は一度も送れず、止まった瞬間だけ送る」状態になる。
    if (watchSnapshotTimer) {
      if (!force) return;
      clearTimeout(watchSnapshotTimer);
      watchSnapshotTimer = 0;
    }
    const minGap = 70;
    const delay = force ? 0 : Math.max(0, minGap - (Date.now() - watchLastSnapshotAt));
    watchSnapshotTimer = setTimeout(() => {
      watchSnapshotTimer = 0;
      sendWatchSnapshot(force);
    }, delay);
  }

  function sendWatchSnapshot(force = false) {
    if (VIEW_MODE !== "player") return;
    watchLastSnapshotAt = Date.now();
    const snapshot = captureWatchSnapshot();
    const signature = JSON.stringify({
      html: snapshot.html,
      forms: snapshot.forms,
      dialog: snapshot.dialog,
      imageDialog: snapshot.imageDialog,
      geometry: snapshot.geometry
    });
    if (!force && signature === watchLastSnapshotSignature && !snapshot.canvases.length) {
      // v42: 画面が変わっていない時にscrollだけを周期送信しない。
      // 実スクロールはwindowのscrollイベント、画面切替はsnapshot側で同期する。
      // 同じ位置情報を定期的に再適用すると、観戦席のレイアウト差で上下往復が起きうる。
      return;
    }
    watchLastSnapshotSignature = signature;
    watchLastHtml = snapshot.html;
    emitWatchMessage({ type: "snapshot", snapshot });
  }

  function captureWatchSnapshot() {
    const forms = Array.from(app.querySelectorAll("input, textarea, select")).map((el, index) => ({
      index,
      value: el.value,
      checked: "checked" in el ? Boolean(el.checked) : undefined,
      selectedIndex: "selectedIndex" in el ? el.selectedIndex : undefined
    }));
    const canvases = Array.from(app.querySelectorAll("canvas")).map((canvas, index) => {
      let data = "";
      try { data = canvas.toDataURL("image/webp", .76); } catch {
        try { data = canvas.toDataURL("image/png"); } catch { data = ""; }
      }
      return { index, id: canvas.id || "", width: canvas.width, height: canvas.height, data };
    }).filter(item => item.data);

    return {
      seq: ++watchSnapshotSeq,
      html: app.innerHTML,
      forms,
      canvases,
      geometry: captureWatchGeometry(),
      scroll: captureScrollState(),
      dialog: dialog ? { open: Boolean(dialog.open), html: dialog.innerHTML } : null,
      imageDialog: imageDialog ? { open: Boolean(imageDialog.open), html: imageDialog.innerHTML } : null
    };
  }

  function captureWatchGeometry() {
    const geometry = {};

    const blocksStage = app.querySelector("#blocksStage");
    const blocksPlay = app.querySelector("#blocksPlay");
    if (blocksStage && blocksPlay) {
      const stageRect = blocksStage.getBoundingClientRect();
      const playRect = blocksPlay.getBoundingClientRect();
      geometry.blocks = Array.from(blocksStage.querySelectorAll(".block-piece")).map(el => {
        const rect = el.getBoundingClientRect();
        const placed = el.classList.contains("placed");
        const dragging = el.classList.contains("dragging");
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        if (placed && playRect.width && playRect.height) {
          return {
            id: el.dataset.piece || "",
            placed: true,
            dragging,
            rx: (centerX - playRect.left) / playRect.width,
            ry: (centerY - playRect.top) / playRect.height
          };
        }
        if (dragging) {
          const id = el.dataset.piece || "";
          const slot = app.querySelector(`#blocksRack [data-home="${CSS.escape(id)}"]`);
          const slotRect = slot?.getBoundingClientRect();
          if (slotRect && playRect.width && playRect.height) {
            const hx = slotRect.left + slotRect.width / 2;
            const hy = slotRect.top + slotRect.height / 2;
            const px = playRect.left + playRect.width / 2;
            const py = playRect.top + playRect.height / 2;
            const vx = px - hx;
            const vy = py - hy;
            const len2 = Math.max(1, vx * vx + vy * vy);
            // ホームスロット→つくる台を「意味のある移動軸」として使う。
            // 横並び/縦並びが違う観戦席でも、ドラッグ途中の位置を同じ進み具合で再現できる。
            const dx = centerX - hx;
            const dy = centerY - hy;
            const dragT = (dx * vx + dy * vy) / len2;
            const dragP = (dx * (-vy) + dy * vx) / len2;
            return { id, placed: false, dragging: true, dragT, dragP };
          }
        }
        return { id: el.dataset.piece || "", placed: false, dragging: false };
      });
    }

    const faceWorld = app.querySelector("#faceWorld");
    const faceTop = app.querySelector("#faceCakeTop");
    if (faceWorld && faceTop) {
      const worldRect = faceWorld.getBoundingClientRect();
      const topRect = faceTop.getBoundingClientRect();
      geometry.face = Array.from(faceWorld.querySelectorAll(".face-piece")).map(el => {
        const rect = el.getBoundingClientRect();
        const placed = el.classList.contains("placed");
        const dragging = el.classList.contains("dragging");
        if (placed && topRect.width && topRect.height) {
          const anchorX = rect.left + rect.width * .5;
          const anchorY = rect.top + rect.height * .78;
          return {
            id: el.dataset.piece || "",
            placed: true,
            dragging,
            rx: (anchorX - topRect.left) / topRect.width,
            ry: (anchorY - topRect.top) / topRect.height
          };
        }
        if (dragging && worldRect.width && worldRect.height) {
          return {
            id: el.dataset.piece || "",
            placed: false,
            dragging: true,
            rx: (rect.left + rect.width / 2 - worldRect.left) / worldRect.width,
            ry: (rect.top + rect.height / 2 - worldRect.top) / worldRect.height
          };
        }
        return { id: el.dataset.piece || "", placed: false, dragging: false };
      });
    }

    return geometry;
  }

  function captureScrollState() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const viewportYRatio = .52;
    const probeY = Math.min(window.innerHeight - 2, Math.max(2, window.innerHeight * viewportYRatio));
    const probeX = Math.min(window.innerWidth - 2, Math.max(2, window.innerWidth * .5));
    const node = document.elementFromPoint(probeX, probeY);
    const target = node?.closest?.(".game-stage, [id], section") || node;
    const rootInfo = cursorRootForElement(target);
    let anchor = null;
    if (rootInfo && target instanceof Element) {
      const rect = target.getBoundingClientRect();
      anchor = {
        root: rootInfo.key,
        id: target.id || "",
        path: elementPathFromRoot(target, rootInfo.root),
        ry: rect.height ? (probeY - rect.top) / rect.height : .5,
        viewportYRatio
      };
    }
    return { ratio: Math.min(1, Math.max(0, window.scrollY / max)), anchor };
  }

  function applyWatchSnapshot(snapshot) {
    if (!snapshot) return;
    const htmlChanged = snapshot.html !== watchLastHtml;
    if (htmlChanged) {
      app.innerHTML = snapshot.html;
      watchLastHtml = snapshot.html;
    }

    const fields = Array.from(app.querySelectorAll("input, textarea, select"));
    for (const item of snapshot.forms || []) {
      const el = fields[item.index];
      if (!el) continue;
      if (typeof item.value === "string") el.value = item.value;
      if (typeof item.checked === "boolean" && "checked" in el) el.checked = item.checked;
      if (Number.isInteger(item.selectedIndex) && "selectedIndex" in el) el.selectedIndex = item.selectedIndex;
    }

    for (const item of snapshot.canvases || []) {
      const canvases = Array.from(app.querySelectorAll("canvas"));
      const canvas = item.id ? document.getElementById(item.id) : canvases[item.index];
      if (!(canvas instanceof HTMLCanvasElement)) continue;
      const key = item.id || `canvas-${item.index}`;
      const seq = Number(snapshot.seq) || 0;

      // width/height の代入はcanvasを即座に消去するので、サイズ変更時だけ行う。
      if (canvas.width !== item.width) canvas.width = item.width;
      if (canvas.height !== item.height) canvas.height = item.height;

      const image = new Image();
      image.onload = () => {
        const latest = watchCanvasAppliedSeq.get(key) || 0;
        if (seq < latest) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        // 前フレームを残したまま新フレームを上から描くことで、白い瞬きを防ぐ。
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        watchCanvasAppliedSeq.set(key, seq);
      };
      image.src = item.data;
    }

    applyWatchGeometry(snapshot.geometry);
    syncDialogMirror(dialog, snapshot.dialog);
    syncDialogMirror(imageDialog, snapshot.imageDialog);
    // v42: snapshotのたびにスクロール位置を再適用しない。
    // 初回/画面切替時だけsnapshotの位置を使い、その後はプレイヤーの実scrollイベントに任せる。
    if (htmlChanged || !watchLastReceivedScroll) applySyncedScroll(snapshot.scroll);
    updateWatchStatus("観戦中・ライブ同期", "connected");
    if (watchLastCursor) applySyncedCursor(watchLastCursor);
  }

  function applyWatchGeometry(geometry) {
    if (!geometry || VIEW_MODE !== "spectator") return;
    applyBlocksWatchGeometry(geometry.blocks);
    applyFaceWatchGeometry(geometry.face);
  }

  function applyBlocksWatchGeometry(items) {
    if (!Array.isArray(items) || !items.length) return;
    const stage = app.querySelector("#blocksStage");
    const play = app.querySelector("#blocksPlay");
    const rack = app.querySelector("#blocksRack");
    const layer = app.querySelector("#blocksDragLayer");
    if (!stage || !play || !rack || !layer) return;
    const stageRect = stage.getBoundingClientRect();
    const playRect = play.getBoundingClientRect();

    for (const item of items) {
      const el = layer.querySelector(`[data-piece="${CSS.escape(item.id || "")}"]`);
      if (!el) continue;
      const w = el.offsetWidth || parseFloat(el.style.width) || 40;
      const h = el.offsetHeight || parseFloat(el.style.height) || 40;
      let x = 0;
      let y = 0;

      if (item.placed) {
        x = playRect.left - stageRect.left + playRect.width * clamp01(item.rx) - w / 2;
        y = playRect.top - stageRect.top + playRect.height * clamp01(item.ry) - h / 2;
      } else if (item.dragging) {
        const slot = rack.querySelector(`[data-home="${CSS.escape(item.id || "")}"]`);
        const slotRect = slot?.getBoundingClientRect();
        if (slotRect) {
          const hx = slotRect.left - stageRect.left + slotRect.width / 2;
          const hy = slotRect.top - stageRect.top + slotRect.height / 2;
          const px = playRect.left - stageRect.left + playRect.width / 2;
          const py = playRect.top - stageRect.top + playRect.height / 2;
          const vx = px - hx;
          const vy = py - hy;
          const t = Math.max(-.35, Math.min(1.35, Number(item.dragT) || 0));
          const p = Math.max(-.8, Math.min(.8, Number(item.dragP) || 0));
          const cx = hx + t * vx + p * (-vy);
          const cy = hy + t * vy + p * vx;
          x = cx - w / 2;
          y = cy - h / 2;
        } else {
          x = (playRect.left - stageRect.left) + playRect.width / 2 - w / 2;
          y = (playRect.top - stageRect.top) + playRect.height / 2 - h / 2;
        }
      } else {
        const slot = rack.querySelector(`[data-home="${CSS.escape(item.id || "")}"]`);
        if (!slot) continue;
        const slotRect = slot.getBoundingClientRect();
        x = slotRect.left - stageRect.left + (slotRect.width - w) / 2;
        y = slotRect.top - stageRect.top + (slotRect.height - h) / 2;
      }

      el.style.left = `${Math.max(0, Math.min(stage.clientWidth - w, x))}px`;
      el.style.top = `${Math.max(0, Math.min(stage.clientHeight - h, y))}px`;
      el.classList.toggle("placed", Boolean(item.placed));
      el.classList.toggle("dragging", Boolean(item.dragging));
    }
  }

  function applyFaceWatchGeometry(items) {
    if (!Array.isArray(items) || !items.length) return;
    const stage = app.querySelector("#faceStage");
    const world = app.querySelector("#faceWorld");
    const bank = app.querySelector("#facePieceBank");
    const top = app.querySelector("#faceCakeTop");
    if (!stage || !world || !bank || !top) return;

    const width = bank.clientWidth || world.clientWidth || 720;
    const narrow = width <= 620;
    stage.classList.toggle("face-narrow-layout", narrow);
    const worldRect = world.getBoundingClientRect();
    const topRect = top.getBoundingClientRect();

    items.forEach((item, index) => {
      const el = bank.querySelector(`[data-piece="${CSS.escape(item.id || "")}"]`);
      if (!el) return;
      const w = el.offsetWidth || 66;
      const h = el.offsetHeight || 66;
      let x;
      let y;

      if (item.placed) {
        const anchorX = topRect.left - worldRect.left + topRect.width * clamp01(item.rx);
        const anchorY = topRect.top - worldRect.top + topRect.height * clamp01(item.ry);
        x = anchorX - w * .5;
        y = anchorY - h * .78;
      } else if (item.dragging) {
        x = width * clamp01(item.rx) - w / 2;
        y = (bank.clientHeight || world.clientHeight) * clamp01(item.ry) - h / 2;
      } else if (narrow) {
        const gapX = 34;
        const rowGap = 78;
        const groupWidth = w * 2 + gapX;
        const startX = Math.max(10, (width - groupWidth) / 2);
        const col = index % 2;
        const row = Math.floor(index / 2);
        x = startX + col * (w + gapX);
        y = 338 + row * rowGap;
      } else {
        const gapX = 48;
        const groupWidth = w * 4 + gapX * 3;
        const startX = Math.max(12, (width - groupWidth) / 2);
        x = startX + index * (w + gapX);
        y = 352;
      }

      const maxX = Math.max(0, width - w);
      const maxY = Math.max(0, (bank.clientHeight || world.clientHeight) - h);
      el.style.left = `${Math.max(0, Math.min(maxX, x))}px`;
      el.style.top = `${Math.max(0, Math.min(maxY, y))}px`;
      el.classList.toggle("placed", Boolean(item.placed));
    });
  }

  function clamp01(value) {
    const n = Number(value);
    return Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
  }

  function syncDialogMirror(targetDialog, source) {
    if (!targetDialog || !source) return;
    if (targetDialog.innerHTML !== source.html) targetDialog.innerHTML = source.html;
    try {
      if (source.open && !targetDialog.open) targetDialog.showModal();
      if (!source.open && targetDialog.open) targetDialog.close();
    } catch {}
  }

  function applySyncedScroll(scroll, force = false) {
    if (!scroll || VIEW_MODE !== "spectator") return;
    watchLastReceivedScroll = scroll;
    if (!force && spectatorFollowIsPaused()) return;

    requestAnimationFrame(() => {
      let top = null;
      const anchor = scroll.anchor;
      if (anchor) {
        let root = null;
        if (anchor.root === "app") root = app;
        if (anchor.root === "confirmDialog") root = dialog;
        if (anchor.root === "imageDialog") root = imageDialog;
        let element = anchor.id ? document.getElementById(anchor.id) : null;
        if (!element && root && Array.isArray(anchor.path)) element = resolveElementPath(root, anchor.path);
        if (element) {
          const rect = element.getBoundingClientRect();
          const pointY = window.scrollY + rect.top + rect.height * clamp01(anchor.ry);
          const desiredViewportY = window.innerHeight * clamp01(anchor.viewportYRatio ?? .52);
          top = pointY - desiredViewportY;
        }
      }

      if (top == null) {
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        top = max * Math.min(1, Math.max(0, Number(scroll.ratio) || 0));
      }

      const maxTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      top = Math.max(0, Math.min(maxTop, top));
      if (Math.abs(window.scrollY - top) > 8) {
        watchProgrammaticScrollUntil = performance.now() + 220;
        window.scrollTo({ top, behavior: "auto" });
      }
    });
  }

  const REACTION_EMOJIS = new Set(["👀", "🤔", "😳", "😂", "✨", "🥰"]);

  function setupReactionDock() {
    const dock = document.getElementById("reactionDock");
    const toggle = document.getElementById("reactionToggle");
    const menu = document.getElementById("reactionMenu");
    if (!dock || !menu) return;

    // v43: 気持ちアイコンは常時表示＋1クリックで送れるようにする。
    // 「💭を開く → 選ぶ」の1手をなくし、遊具中でも反応を出しやすくする。
    if (toggle) toggle.hidden = true;
    menu.hidden = false;
    dock.classList.add("ready", "menu-open");

    menu.querySelectorAll("[data-reaction]").forEach(button => {
      button.addEventListener("click", () => {
        const anchor = watchReactionAnchorCursor || watchLastGameplayCursor || watchLastCursor;
        sendReaction(button.dataset.reaction || "✨", anchor);
        requestAnimationFrame(() => positionReactionDock(watchLastGameplayCursor || anchor, true));
      });
    });

    // 将来のAI/MCP接続用。画面上の選択UIをクリックしなくても、
    // 同じreactionイベントを直接送れる細い入口を先に用意しておく。
    window.mitateYuenchiWatch = {
      react(emoji) { return sendReaction(emoji, watchReactionAnchorCursor || watchLastGameplayCursor || watchLastCursor); },
      reactAt(emoji, cursor) { return sendReaction(emoji, cursor || watchReactionAnchorCursor || watchLastGameplayCursor || watchLastCursor); },
      getLastGameplayCursor() { return watchLastGameplayCursor ? structuredClone(watchLastGameplayCursor) : null; }
    };
  }

  function sendReaction(emoji, cursorOverride = null) {
    if (!REACTION_EMOJIS.has(emoji)) return false;
    const cursor = cursorOverride || watchReactionAnchorCursor || watchLastGameplayCursor || watchLastCursor || { visible: false, xRatio: .5, yRatio: .5 };
    showReactionBubble(emoji, cursor);
    emitWatchMessage({ type: "reaction", emoji, cursor });
    return true;
  }

  function positionReactionDock(cursor, menuOpen = false) {
    if (VIEW_MODE !== "player") return;
    const dock = document.getElementById("reactionDock");
    if (!dock) return;

    // v46: 気持ちアイコンの位置はカーソル追従ではなく、画面右下へ固定。
    // いつでも見つけやすく、画面端で切れたり、カーソルを追いかけて落ち着かない挙動を避ける。
    // パレット自体も6個横並びから3×2へ小さくして、ゲーム面へのかぶりを減らす。
    dock.style.left = "";
    dock.style.top = "";
    dock.classList.add("ready");
  }

  function showReactionBubble(emoji, cursor) {
    const bubble = document.getElementById("reactionBubble");
    if (!bubble) return;
    const point = clampSpectatorCursorPoint(resolveCursorPoint(cursor));
    // v43: bubbleは上へ30pxほど浮くので、その分も含めて安全域を確保する。
    const x = Math.min(window.innerWidth - 76, Math.max(10, point.x));
    const y = Math.min(window.innerHeight - 54, Math.max(46, point.y));
    bubble.textContent = emoji;
    bubble.style.left = `${x}px`;
    bubble.style.top = `${y}px`;
    bubble.classList.remove("show");
    requestAnimationFrame(() => bubble.classList.add("show"));
    if (watchReactionTimer) clearTimeout(watchReactionTimer);
    watchReactionTimer = setTimeout(() => bubble.classList.remove("show"), 2800);
  }

  function cursorRootForElement(element) {
    if (!element) return null;
    if (app.contains(element)) return { key: "app", root: app };
    if (dialog?.contains(element)) return { key: "confirmDialog", root: dialog };
    if (imageDialog?.contains(element)) return { key: "imageDialog", root: imageDialog };
    return null;
  }

  function elementPathFromRoot(element, root) {
    const path = [];
    let node = element;
    while (node && node !== root) {
      const parent = node.parentElement;
      if (!parent) return null;
      path.unshift(Array.prototype.indexOf.call(parent.children, node));
      node = parent;
    }
    return node === root ? path : null;
  }

  function resolveElementPath(root, path) {
    let node = root;
    for (const index of path || []) {
      if (!node?.children?.[index]) return null;
      node = node.children[index];
    }
    return node;
  }

  function cursorPayloadFromEvent(event, visible, pressing = false) {
    const target = event?.target instanceof Element ? event.target : null;
    const anchorTarget = target?.closest("[id], button, canvas, input, textarea, select, .game-stage, .attraction-card, .question-image-button") || target;
    const rootInfo = cursorRootForElement(anchorTarget);
    let anchor = null;
    if (rootInfo && anchorTarget) {
      const rect = anchorTarget.getBoundingClientRect();
      anchor = {
        root: rootInfo.key,
        id: anchorTarget.id || "",
        path: elementPathFromRoot(anchorTarget, rootInfo.root),
        rx: rect.width ? (event.clientX - rect.left) / rect.width : .5,
        ry: rect.height ? (event.clientY - rect.top) / rect.height : .5
      };
    }
    return {
      visible,
      pressing,
      xRatio: event ? event.clientX / Math.max(1, window.innerWidth) : .5,
      yRatio: event ? event.clientY / Math.max(1, window.innerHeight) : .5,
      anchor
    };
  }

  function resolveCursorPoint(cursor) {
    if (!cursor) return { x: window.innerWidth * .5, y: window.innerHeight * .5 };
    const anchor = cursor.anchor;
    if (anchor) {
      let root = null;
      if (anchor.root === "app") root = app;
      if (anchor.root === "confirmDialog") root = dialog;
      if (anchor.root === "imageDialog") root = imageDialog;
      let element = anchor.id ? document.getElementById(anchor.id) : null;
      if (!element && root && Array.isArray(anchor.path)) element = resolveElementPath(root, anchor.path);
      if (element) {
        const rect = element.getBoundingClientRect();
        return {
          x: rect.left + rect.width * Math.min(1, Math.max(0, Number(anchor.rx) || 0)),
          y: rect.top + rect.height * Math.min(1, Math.max(0, Number(anchor.ry) || 0))
        };
      }
    }
    return {
      x: window.innerWidth * Math.min(1, Math.max(0, Number(cursor.xRatio) || 0)),
      y: window.innerHeight * Math.min(1, Math.max(0, Number(cursor.yRatio) || 0))
    };
  }

  function clampSpectatorCursorPoint(point) {
    if (VIEW_MODE !== "spectator") return point;
    // v43: 観戦者が手動スクロールしてプレイヤーの操作位置が画面外になっても、
    // おててだけは画面端で踏みとどまる。ページ自体は動かさない。
    const padLeft = 8;
    const padTop = 8;
    const padRight = 58;
    const padBottom = 62;
    return {
      x: Math.min(window.innerWidth - padRight, Math.max(padLeft, point.x)),
      y: Math.min(window.innerHeight - padBottom, Math.max(padTop, point.y))
    };
  }

  function applySyncedCursor(cursor) {
    if (!cursor) return;
    watchLastCursor = cursor;
    const hand = document.getElementById("observerHand");
    if (!hand) return;
    if (!cursor.visible) {
      hand.classList.remove("visible", "pressing");
      return;
    }

    // v43: 観戦席では、プレイヤーの操作位置が画面外へ出ても
    // ページを動かさず、おててだけを画面端にクランプして見失わないようにする。
    const point = clampSpectatorCursorPoint(resolveCursorPoint(cursor));
    hand.style.left = `${point.x}px`;
    hand.style.top = `${point.y}px`;
    hand.classList.toggle("pressing", Boolean(cursor.pressing));
    hand.classList.add("visible");
  }

  function preloadQuestionImage(src) {
    const cached = questionImagePreloads.get(src);
    if (cached) return cached.ready;

    const image = new Image();
    image.decoding = "async";

    const ready = new Promise(resolve => {
      image.onload = () => {
        if (typeof image.decode === "function") {
          image.decode().catch(() => {}).finally(() => resolve(true));
        } else {
          resolve(true);
        }
      };
      image.onerror = () => resolve(false);
    });

    questionImagePreloads.set(src, { image, ready });
    image.src = src;
    return ready;
  }

  function preloadQuestionImages(index) {
    const q = questions[index];
    if (!q) return Promise.resolve([]);
    return Promise.all(q.images.map(item => preloadQuestionImage(item.src)));
  }

  function setupQuestionImageDialog() {
    if (!imageDialog) return;

    imageDialogClose.onclick = () => imageDialog.close();
    imageDialogPrev.onclick = () => {
      if (activeQuestionImageIndex <= 0) return;
      activeQuestionImageIndex -= 1;
      updateQuestionImageDialog();
    };
    imageDialogNext.onclick = () => {
      if (activeQuestionImageIndex >= activeQuestionImages.length - 1) return;
      activeQuestionImageIndex += 1;
      updateQuestionImageDialog();
    };
    imageDialog.addEventListener("close", () => {
      if (activeQuestionImageOpener?.isConnected) activeQuestionImageOpener.focus();
      activeQuestionImageOpener = null;
    });
  }

  function openQuestionImageDialog(images, index, opener) {
    if (!imageDialog || !images.length) return;
    activeQuestionImages = images;
    activeQuestionImageIndex = index;
    activeQuestionImageOpener = opener;
    updateQuestionImageDialog();
    imageDialog.showModal();
  }

  function updateQuestionImageDialog() {
    const item = activeQuestionImages[activeQuestionImageIndex];
    if (!item) return;
    imageDialogImg.src = item.src;
    imageDialogImg.alt = item.label;
    imageDialogTitle.textContent = item.label;
    imageDialogCount.textContent = activeQuestionImages.length > 1
      ? `${activeQuestionImageIndex + 1} / ${activeQuestionImages.length}`
      : "拡大表示";
    imageDialogPrev.disabled = activeQuestionImageIndex === 0;
    imageDialogNext.disabled = activeQuestionImageIndex === activeQuestionImages.length - 1;
    const showNav = activeQuestionImages.length > 1;
    imageDialogPrev.hidden = !showNav;
    imageDialogNext.hidden = !showNav;
  }

  function focusScreenHeading() {
    requestAnimationFrame(() => {
      const heading = app.querySelector("h2");
      if (!heading) return;
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    });
  }

  function setupObserverHand() {
    const hand = document.getElementById("observerHand");
    if (!hand) return;

    let pressing = false;
    let lastMoveSent = 0;

    const update = (event, force = false, rememberAction = false) => {
      const target = event.target instanceof Element ? event.target : null;
      const inReactionDock = Boolean(target?.closest("#reactionDock"));
      if (inReactionDock) return; // 選択中も、観戦席のおててはゲーム上の元位置に残す。
      const inWatchableView = Boolean(target?.closest("#app, dialog[open]"));

      if (!inWatchableView) {
        hand.classList.remove("visible", "pressing");
        if (force || watchLastCursor?.visible) {
          watchLastCursor = cursorPayloadFromEvent(event, false, false);
          emitWatchMessage({ type: "cursor", cursor: watchLastCursor });
        }
        return;
      }

      const cursor = cursorPayloadFromEvent(event, true, pressing);
      watchLastCursor = cursor;
      watchLastGameplayCursor = cursor;
      // v49: 気持ちバブルの基準点は、単なるカーソル移動ではなく
      // ゲーム上で実際にクリック／ドラッグ操作した最後の位置として覚える。
      // 右下固定パレットへ人間がマウス移動する途中で基準点が上書きされるのを防ぐ。
      if (rememberAction) watchReactionAnchorCursor = cursor;
      positionReactionDock(cursor, true);
      const point = resolveCursorPoint(cursor);
      hand.style.left = `${point.x}px`;
      hand.style.top = `${point.y}px`;
      hand.classList.toggle("pressing", pressing);
      hand.classList.add("visible");

      const now = performance.now();
      if (force || now - lastMoveSent >= 45) {
        lastMoveSent = now;
        emitWatchMessage({ type: "cursor", cursor });
        if (target?.closest("canvas")) scheduleWatchSnapshot(false);
      }
    };

    document.addEventListener("pointermove", event => update(event, false), { passive: true });
    document.addEventListener("pointerdown", event => {
      if (event.target instanceof Element && event.target.closest("#reactionDock")) return;
      pressing = true;
      document.getElementById("reactionDock")?.classList.add("gameplay-active");
      update(event, true, true);
    }, { passive: true });
    document.addEventListener("pointerup", event => {
      pressing = false;
      document.getElementById("reactionDock")?.classList.remove("gameplay-active");
      update(event, true, true);
      // v40: ドラッグ終了やクリック後の確定状態を、通常のMutation監視任せにせず必ず届ける。
      setTimeout(() => scheduleWatchSnapshot(true), 30);
    }, { passive: true });
    document.addEventListener("pointercancel", event => {
      pressing = false;
      document.getElementById("reactionDock")?.classList.remove("gameplay-active");
      update(event, true, true);
      setTimeout(() => scheduleWatchSnapshot(true), 30);
    }, { passive: true });
    window.addEventListener("blur", () => {
      pressing = false;
      document.getElementById("reactionDock")?.classList.remove("gameplay-active");
      hand.classList.remove("visible", "pressing");
      if (watchLastCursor) {
        watchLastCursor = { ...watchLastCursor, visible: false, pressing: false };
        emitWatchMessage({ type: "cursor", cursor: watchLastCursor });
      }
    });
  }

  function defaultState() {
    return {
      screen: "start",
      questionIndex: 0,
      helpStep: 0,
      answerRevealed: false,
      answerText: "",
      currentGrade: null,
      shownChoices: [],
      played: [],
      ridesThisQuestion: 0,
      selectedAttraction: null,
      attractionReturnScreen: "recommend",
      lastRecord: null,
      history: []
    };
  }

  function loadState() {
    try {
      return { ...defaultState(), ...(JSON.parse(readRunStorage(GAME_STATE_STORAGE_KEY)) || {}) };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    writeRunStorage(GAME_STATE_STORAGE_KEY, JSON.stringify(state));
    scheduleWatchSnapshot(false);
  }

  function setScreen(screen) {
    state.screen = screen;
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    focusScreenHeading();
  }

  function render() {
    if (state.screen === "start") return renderStart();
    if (state.screen === "question") return renderQuestion();
    if (state.screen === "recommend") return renderRecommendations();
    if (state.screen === "allAttractions") return renderAllAttractions();
    if (state.screen === "attraction") return renderAttraction();
    if (state.screen === "result") return renderResult();
    if (state.screen === "finish") return renderFinish();
    if (state.screen === "exit") return renderExit();
  }

  function progressHtml() {
    return `<div class="progress" aria-label="共通問題の進み具合">${questions.map((_, i) => `<div class="progress-dot ${i < state.questionIndex ? "done" : i === state.questionIndex ? "current" : ""}"></div>`).join("")}</div>`;
  }

  function renderStart() {
    app.innerHTML = `
      <section class="panel start-screen">
        <div class="hero">🎡</div>
        <p class="eyebrow">見立て遊園地・共通問題は全15問／この1周では5問</p>
        <h2>今日は、どんなふうに見えるかな。</h2>
        <p class="small-note">この1周では、全15問の中から5つの共通問題に挑戦します。正解を確認したあとに自分でA〜Dを選びます。おすすめは案内だけ。気になる遊具を自由に選んでね。</p>
        <div class="button-row" style="justify-content:center">
          <button class="primary" id="startVisit">入園する</button>
        </div>
        <p class="small-note" style="margin-top:18px">12種類すべての遊具を実際に遊べます。気になる遊具から自由に遊んでね。</p>
      </section>`;
    document.getElementById("startVisit").onclick = async event => {
      if (questionTransitionInProgress) return;
      questionTransitionInProgress = true;
      const button = event.currentTarget;
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = "画像を準備中…";
      try {
        await preloadQuestionImages(state.questionIndex);
        setScreen("question");
      } finally {
        questionTransitionInProgress = false;
        if (button.isConnected) {
          button.disabled = false;
          button.textContent = originalText;
        }
      }
    };
  }

  function renderQuestion() {
    const q = questions[state.questionIndex];
    // v45: 今の問題を解いている間に、次の問題画像まで先回りして準備する。
    // 将来15問へ増えても全画像は一括ロードせず、「今＋次」だけに抑える。
    preloadQuestionImages(state.questionIndex + 1);
    const imgs = q.images.map((i, index) => `
      <figure class="image-frame">
        <button class="question-image-button" type="button" data-question-image-index="${index}" aria-label="${escapeHtml(i.label)}を拡大表示">
          <img src="${i.src}" alt="${escapeHtml(i.label)}">
          <span class="zoom-cue" aria-hidden="true">🔍 拡大</span>
        </button>
        <figcaption>${escapeHtml(i.label)}</figcaption>
      </figure>`).join("");
    app.innerHTML = `
      <section class="panel">
        ${progressHtml()}
        <div class="section-title">
          <div>
            <p class="eyebrow">共通問題 ${q.id} / ${questions.length}</p>
            <h2>${escapeHtml(q.category)}</h2>
          </div>
          <span class="badge">見る 👀</span>
        </div>
        <h3>${escapeHtml(q.prompt)}</h3>
        <div class="question-images ${q.images.length === 2 ? "two" : ""}">${imgs}</div>
        <label for="answerInput"><strong>答えを書いてね</strong></label>
        <textarea id="answerInput" class="answer-box" placeholder="ここに自由に答えてね">${escapeHtml(state.answerText || "")}</textarea>
        <div class="button-row">
          <button class="primary" id="revealAnswer" ${String(state.answerText || "").trim() ? "" : "disabled"}>解答する</button>
          <button class="ghost" id="giveUpAnswer">わからない</button>
          <button class="ghost help-button" id="helpBtn" ${state.helpStep >= q.help.length ? "disabled" : ""}>
            🐾 ${state.helpStep === 0 ? `おたすけ（全${q.help.length}段階）` : state.helpStep < q.help.length ? `次のおたすけを見る（${state.helpStep + 1}/${q.help.length}）` : "おたすけを全部見たよ"}
          </button>
        </div>
        <p class="help-count-note">🐾 おたすけは${q.help.length}段階あるよ。必要なところまで使ってね。</p>
        ${state.helpStep ? `<div class="help-stack">${q.help.slice(0, state.helpStep).map((hint, i) => `<div class="help-box"><strong>🐾 おたすけ ${i + 1}/${q.help.length}</strong><br>${escapeHtml(hint)}</div>`).join("")}</div>` : ""}
        ${state.answerRevealed ? answerRevealHtml(q) : ""}
      </section>`;

    const input = document.getElementById("answerInput");
    const revealBtn = document.getElementById("revealAnswer");
    input.addEventListener("input", () => {
      state.answerText = input.value;
      revealBtn.disabled = !input.value.trim();
      saveState();
    });
    revealBtn.onclick = () => {
      state.answerText = input.value;
      if (!state.answerText.trim()) return;
      state.answerRevealed = true;
      saveState();
      renderQuestion();
    };
    document.getElementById("giveUpAnswer").onclick = () => {
      state.answerText = "";
      state.answerRevealed = true;
      saveState();
      renderQuestion();
    };
    const helpBtn = document.getElementById("helpBtn");
    helpBtn.onclick = () => {
      if (state.helpStep >= q.help.length) return;
      state.helpStep += 1;
      saveState();
      renderQuestion();
    };
    document.querySelectorAll("[data-question-image-index]").forEach(btn => {
      btn.onclick = () => openQuestionImageDialog(q.images, Number(btn.dataset.questionImageIndex), btn);
    });
    document.querySelectorAll("[data-grade]").forEach(btn => {
      btn.onclick = () => chooseGrade(btn.dataset.grade);
    });
  }

  function answerRevealHtml(q) {
    return `
      <div class="answer-reveal"><strong>${escapeHtml(q.answer)}</strong></div>
      <div style="margin-top:20px">
        <h3>自分の答えは、どれに近かった？</h3>
        <p class="small-note">正解・不正解の点数ではなく、「どう見えていたか」を自分で選ぶところです。</p>
        <div class="self-grid">
          ${Object.entries(q.self).map(([grade, text]) => `<button class="choice-button" data-grade="${grade}"><strong>${grade}</strong>　${escapeHtml(text)}</button>`).join("")}
        </div>
      </div>`;
  }

  function chooseGrade(grade) {
    if (gradeTransitionTimer) return;
    const q = questions[state.questionIndex];

    // v40: 観戦席にも「どれを選んだか」が見える時間を作る。
    const buttons = Array.from(document.querySelectorAll("[data-grade]"));
    buttons.forEach(btn => {
      const selected = btn.dataset.grade === grade;
      btn.disabled = true;
      btn.classList.toggle("watch-selected", selected);
      btn.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    const grid = document.querySelector(".self-grid");
    if (grid) {
      const echo = document.createElement("div");
      echo.className = "grade-watch-echo";
      echo.textContent = `${grade} を選びました`;
      grid.insertAdjacentElement("afterend", echo);
    }
    scheduleWatchSnapshot(true);

    gradeTransitionTimer = setTimeout(() => {
      gradeTransitionTimer = 0;
      state.currentGrade = grade;
      const unplayed = Object.keys(attractions).filter(id => !state.played.includes(id));
      let recs;
      if (grade === "D") {
        recs = shuffle(unplayed.length >= 3 ? unplayed : Object.keys(attractions)).slice(0, 3);
      } else {
        recs = [...q.recs[grade]];
        const sideCandidates = unplayed.filter(id => !recs.includes(id));
        const fallback = Object.keys(attractions).filter(id => !recs.includes(id));
        const side = randomOne(sideCandidates.length ? sideCandidates : fallback);
        if (side) recs.push(side);
      }
      state.shownChoices = recs;
      state.history.push({ question: q.id, questionKey: q.key || `${q.id}-L1`, level: q.level || 1, grade, answerText: state.answerText });
      saveState();
      setScreen("recommend");
    }, 900);
  }

  function renderRecommendations() {
    const grade = state.currentGrade;
    const q = questions[state.questionIndex];
    const gradeText = grade && q?.self?.[grade] ? q.self[grade] : "";
    const freeMode = grade === "D";
    const choices = state.shownChoices;
    app.innerHTML = `
      <section class="panel">
        ${progressHtml()}
        ${gradeText ? `
          <div class="answer-reveal" style="margin:0 0 22px">
            <span class="small-note">今回の自己判定</span><br>
            <strong>${escapeHtml(grade)}　${escapeHtml(gradeText)}</strong>
          </div>` : ""}
        ${freeMode ? `
          <div class="recommend-block">
            <p class="eyebrow">見立て保留</p>
            <h2>🎪 今日は自由に選ぼう</h2>
            <p class="small-note">今は無理に見立てず、未体験の遊具から3つ持ってきたよ。気になるものを選んでね！</p>
            <div class="card-grid">${choices.map(attractionCardHtml).join("")}</div>
          </div>` : `
          <div class="recommend-block">
            <h2>🎡 見立ておすすめ</h2>
            <div class="card-grid">${choices.slice(0, 2).map(attractionCardHtml).join("")}</div>
          </div>
          <div class="recommend-block">
            <h2>🎪 今日の寄り道</h2>
            <div class="card-grid single-center">${choices[2] ? attractionCardHtml(choices[2]) : ""}</div>
          </div>`}
        <div class="recommend-block" style="text-align:center">
          <p class="small-note">この3つ以外の遊具も選べるよ！</p>
          <button class="secondary" id="showAll">ほかの遊具も見る</button>
        </div>
      </section>`;
    bindAttractionCards();
    document.getElementById("showAll").onclick = () => setScreen("allAttractions");
  }

  function renderAllAttractions() {
    const hidden = new Set(state.shownChoices);
    const ids = shuffle(Object.keys(attractions).filter(id => !hidden.has(id)));
    const canSkipExtra = state.ridesThisQuestion >= 1;
    app.innerHTML = `
      <section class="panel">
        <div class="list-tools">
          <div>
            <p class="eyebrow">遊具一覧</p>
            <h2 style="margin-bottom:0">好きな遊具を選んでね</h2>
            <p class="small-note" style="margin:.45rem 0 0">ここには、さっきのおすすめ3つ以外の遊具が並んでいます。おすすめは［おすすめへ戻る］から選べるよ。</p>
          </div>
          <button class="ghost" id="backRecommend">おすすめへ戻る</button>
        </div>
        ${canSkipExtra ? `<div class="skip-extra-box"><div><strong>やっぱり次へ進む？</strong><p class="small-note">もう1つ遊ばずに、そのまま次の共通問題へ進んでも大丈夫。</p></div><button class="primary" id="skipExtra">${state.questionIndex === questions.length - 1 ? "今日の見立てを見る" : "次の共通問題へ"}</button></div>` : ""}
        <div class="card-grid">${ids.map(attractionCardHtml).join("")}</div>
      </section>`;
    bindAttractionCards();
    document.getElementById("backRecommend").onclick = () => setScreen("recommend");
    const skipExtra = document.getElementById("skipExtra");
    if (skipExtra) skipExtra.onclick = advanceQuestion;
  }

  function attractionCardHtml(id) {
    const a = attractions[id];
    const played = state.played.includes(id);
    return `<button class="attraction-card" data-attraction="${id}">
      ${played ? `<span class="played-badge">✅ 遊んだよ</span>` : ""}
      <div class="attraction-icon">${a.icon}</div>
      <div class="attraction-name">${escapeHtml(a.name)}</div>
      <p class="attraction-desc">${escapeHtml(a.desc)}</p>
    </button>`;
  }

  function bindAttractionCards() {
    document.querySelectorAll("[data-attraction]").forEach(card => {
      card.onclick = () => openConfirm(card.dataset.attraction);
    });
  }

  function openConfirm(id) {
    const a = attractions[id];
    dialogBody.innerHTML = `<div class="confirm-content">
      <div class="confirm-icon">${a.icon}</div>
      <h2>${escapeHtml(a.name)}</h2>
      <p>${escapeHtml(a.desc)}</p>
      ${!a.implemented ? `<p class="small-note">🚧 この遊具の中身は施工中です。</p>` : ""}
      <div class="button-row">
        <button class="primary" id="confirmPlay">この遊具で遊ぶ！</button>
        <button class="ghost" id="cancelPlay">やっぱりほかを見る</button>
      </div>
    </div>`;
    dialog.showModal();
    document.getElementById("confirmPlay").onclick = () => {
      dialog.close();
      state.attractionReturnScreen = state.screen === "allAttractions" ? "allAttractions" : "recommend";
      state.selectedAttraction = id;
      saveState();
      setScreen("attraction");
    };
    document.getElementById("cancelPlay").onclick = () => dialog.close();
  }

  function renderAttraction() {
    const id = state.selectedAttraction;
    const a = attractions[id];
    const renderer = {
      electric: renderElectricGame,
      trace: renderTraceGame,
      sequence: renderSequenceGame,
      stop: renderStopGame,
      sort: renderSortGame,
      hold: renderHoldGame,
      release: renderReleaseGame,
      memory: renderMemoryGame,
      colorMaze: renderColorMazeGame,
      face: renderFaceGame,
      blocks: renderBlocksGame,
      delivery: renderDeliveryGame
    }[id];

    if (renderer) {
      renderer();
    } else {
      app.innerHTML = `
        <section class="panel game-wrap">
          <div>
            <p class="eyebrow">見立て遊園地・遊具</p>
            <h2>${a.icon} ${escapeHtml(a.name)}</h2>
            <p>${escapeHtml(a.desc)}</p>
          </div>
          <div class="game-stage placeholder-stage">
            <div>
              <div class="big">🚧</div>
              <h3>この遊具の中身は、これから建設するよ</h3>
              <p class="small-note">この遊具は現在準備中です。</p>
              <button class="primary" id="placeholderStart">スタート！</button>
            </div>
          </div>
        </section>`;
      document.getElementById("placeholderStart").onclick = () => {
        const started = performance.now();
        setTimeout(() => finishAttraction({ "今日の記録": "準備中の遊具を確認", "遊んだ時間": `${((performance.now() - started) / 1000).toFixed(1)}秒` }), 250);
      };
    }

    installAttractionEscapeControls();
  }

  function installAttractionEscapeControls() {
    const wrap = app.querySelector(".game-wrap");
    if (!wrap || wrap.querySelector(".attraction-escape-tools")) return;

    const tools = document.createElement("div");
    tools.className = "attraction-escape-tools";
    tools.innerHTML = `
      <div>
        <strong>うまく進めない時は</strong>
        <p class="small-note">無理に別の画面へ移ろうとせず、この遊具を最初からやり直すか、いったん遊具選びへ戻ってね。</p>
      </div>
      <div class="button-row attraction-escape-buttons">
        <button class="secondary" id="restartAttraction" type="button">↻ この遊具を最初から</button>
        <button class="ghost" id="leaveAttraction" type="button">← この遊具をやめる</button>
      </div>`;

    const firstStage = wrap.querySelector(".game-stage");
    if (firstStage) wrap.insertBefore(tools, firstStage);
    else wrap.appendChild(tools);

    document.getElementById("restartAttraction")?.addEventListener("click", () => {
      state.lastRecord = null;
      saveState();
      reloadPlayerWithHandoff();
    });

    document.getElementById("leaveAttraction")?.addEventListener("click", () => {
      const target = state.attractionReturnScreen === "allAttractions" ? "allAttractions" : "recommend";
      state.selectedAttraction = null;
      state.lastRecord = null;
      state.screen = target;
      saveState();
      reloadPlayerWithHandoff();
    });
  }


  function renderElectricGame() {
    const a = attractions.electric;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとリングを動かせるようになって、計測も開始するよ。STARTのリングをつかんで、光る電線に触れないようにGOALまで運んでね。触れても失格にはならず、直前の安全な場所へ戻ります。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="electricStatus">まだ始まっていません</span>
          <button class="primary" id="electricStart">スタート！</button>
        </div>
        <div class="game-stage">
          <canvas id="electricCanvas" class="electric-canvas" width="720" height="380" aria-label="ビリビリ電線迷路"></canvas>
          <div class="electric-toast" id="electricToast" aria-live="polite"></div>
          <div class="game-overlay" id="electricOverlay">
            <div><div style="font-size:2.5rem">⚡</div><strong>スタートを押したら電線迷路が開くよ</strong></div>
          </div>
        </div>
      </section>`;

    setupElectricGame();
  }

  function setupElectricGame() {
    const canvas = document.getElementById("electricCanvas");
    const ctx = canvas.getContext("2d");
    const startBtn = document.getElementById("electricStart");
    const overlay = document.getElementById("electricOverlay");
    const status = document.getElementById("electricStatus");
    const toast = document.getElementById("electricToast");

    const path = [
      [70, 300], [155, 300], [155, 175], [285, 175], [285, 275],
      [410, 275], [410, 110], [555, 110], [555, 215], [655, 215]
    ];
    const safeHalfWidth = 42;
    const grabRadius = 46;
    const goalRadius = 38;
    let active = false;
    let dragging = false;
    let startedAt = 0;
    let hitCount = 0;
    let marker = [...path[0]];
    let lastSafe = [...path[0]];
    let safeTrail = [[...path[0]]];
    let pointerId = null;
    let retreating = false;

    draw();

    startBtn.onclick = () => {
      active = true;
      dragging = false;
      startedAt = performance.now();
      hitCount = 0;
      marker = [...path[0]];
      lastSafe = [...path[0]];
      safeTrail = [[...path[0]]];
      pointerId = null;
      retreating = false;
      overlay.style.display = "none";
      startBtn.disabled = true;
      toast.classList.remove("show");
      status.textContent = "STARTのリングをつかんで、GOALまで運んでね ⚡";
      draw();
    };

    canvas.addEventListener("pointerdown", e => {
      if (!active || retreating) return;
      const p = pointFromEvent(e);
      if (distance(p, marker) > grabRadius) return;
      dragging = true;
      pointerId = e.pointerId;
      toast.classList.remove("show");
      canvas.classList.remove("electric-zap");
      canvas.setPointerCapture(e.pointerId);
      status.textContent = "電線に触れないように、ゆっくりどうぞ 👀";
    });

    canvas.addEventListener("pointermove", e => {
      if (!active || retreating || !dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      const p = pointFromEvent(e);
      if (!segmentMovementIsSafe(marker, p)) {
        zap();
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        dragging = false;
        pointerId = null;
        const retreatTarget = findRetreatPoint(34);
        animateRetreat(retreatTarget);
        return;
      }

      marker = p;
      lastSafe = [...p];
      safeTrail.push([...p]);
      if (safeTrail.length > 120) safeTrail.shift();
      draw();

      if (distance(marker, path[path.length - 1]) < goalRadius) {
        active = false;
        dragging = false;
        const seconds = (performance.now() - startedAt) / 1000;
        status.textContent = "GOAL！ 電線迷路を抜けたよ 🎉";
        toast.textContent = "ゴール！ ビリビリせずに抜けられたかな？ ✨";
        toast.classList.add("show");
        draw();
        setTimeout(() => finishAttraction({ "ゴールまでの時間": formatDuration(seconds), "電線に触れた回数": `${hitCount}回` }), 1100);
      }
    });

    canvas.addEventListener("pointerup", e => {
      if (!dragging) return;
      dragging = false;
      pointerId = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      if (active) status.textContent = "リングをもう一度つかめば、続きから進めるよ ⚡";
    });
    canvas.addEventListener("pointercancel", () => { dragging = false; pointerId = null; });

    function zap() {
      hitCount += 1;
      canvas.classList.remove("electric-zap");
      void canvas.offsetWidth;
      canvas.classList.add("electric-zap");
      toast.textContent = hitCount % 2 ? "ビリッ！ 電線に触れたみたい。少し戻るよ ⚡" : "ビリビリッ！ ここは通れないみたい。戻ったところから再開しよう ⚡";
      toast.classList.add("show");
    }

    function findRetreatPoint(retreatDistance = 34) {
      if (safeTrail.length <= 1) return [...path[0]];
      const from = safeTrail[safeTrail.length - 1];
      for (let i = safeTrail.length - 2; i >= 0; i--) {
        if (distance(from, safeTrail[i]) >= retreatDistance) {
          safeTrail = safeTrail.slice(0, i + 1);
          return [...safeTrail[safeTrail.length - 1]];
        }
      }
      safeTrail = [[...safeTrail[0]]];
      return [...safeTrail[0]];
    }

    function animateRetreat(target) {
      retreating = true;
      const from = [...marker];
      const started = performance.now();
      const duration = 190;

      function step(now) {
        const raw = Math.min(1, (now - started) / duration);
        // 少しだけ弾むような ease-out。罰っぽくない「ぽよんっ」戻り。
        const t = 1 - Math.pow(1 - raw, 3);
        marker = [
          from[0] + (target[0] - from[0]) * t,
          from[1] + (target[1] - from[1]) * t,
        ];
        draw();
        if (raw < 1) {
          requestAnimationFrame(step);
          return;
        }
        marker = [...target];
        lastSafe = [...target];
        retreating = false;
        status.textContent = "ぽよんっ。戻ったリングをつかんで、そこから続けてね ⚡";
        draw();
      }

      requestAnimationFrame(step);
    }

    function pointFromEvent(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)];
    }

    function segmentMovementIsSafe(from, to) {
      const d = distance(from, to);
      const steps = Math.max(1, Math.ceil(d / 7));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const sample = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
        if (distanceToPolyline(sample, path) > safeHalfWidth) return false;
      }
      return true;
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, "#fffaf2");
      bg.addColorStop(1, "#f8f2ff");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = "28px sans-serif";
      ctx.fillText("🎡", 618, 72);
      ctx.fillText("✨", 330, 70);
      ctx.fillText("🎈", 80, 90);

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // 外側の光る電線
      ctx.shadowColor = "rgba(130, 88, 196, .42)";
      ctx.shadowBlur = 18;
      ctx.strokeStyle = "#7450ad";
      ctx.lineWidth = 112;
      strokePath();

      // 電線の内側にある安全な通路
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#f5eaff";
      ctx.lineWidth = 88;
      strokePath();
      ctx.strokeStyle = "#fffaf4";
      ctx.lineWidth = 72;
      strokePath();

      // 電線らしい点線の発光
      ctx.setLineDash([7, 14]);
      ctx.strokeStyle = "rgba(255,255,255,.88)";
      ctx.lineWidth = 3;
      strokePath();
      ctx.setLineDash([]);
      ctx.restore();

      drawStation(path[0], "START", "⚡");
      drawStation(path[path.length - 1], "GOAL", "🏁");

      // 動かすリング
      ctx.save();
      ctx.shadowColor = "rgba(230, 168, 53, .55)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#fff7cd";
      ctx.strokeStyle = "#d99b31";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(marker[0], marker[1], 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9d6a19";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("○", marker[0], marker[1] + 1);
      ctx.restore();
    }

    function strokePath() {
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
      ctx.stroke();
    }

    function drawStation(p, label, emoji) {
      ctx.save();
      ctx.font = "26px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(emoji, p[0], p[1] - 42);
      ctx.fillStyle = "#5f5268";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(label, p[0], p[1] + 48);
      ctx.restore();
    }
  }


  function renderColorMazeGame() {
    const a = attractions.colorMaze;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すと迷路が開いて、計測も開始するよ。上の案内で指定された「色」で書かれている札を選んで進んでね。札に書いてある色の名前には、ちょっとだけ惑わされないでね 🎨</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="colorMazeStatus">まだ始まっていません</span>
          <button class="primary" id="colorMazeStart">スタート！</button>
        </div>
        <div class="game-stage color-maze-stage" id="colorMazeStage">
          <div class="color-maze-world">
            <div class="color-maze-guide" id="colorMazeGuide">スタートを押したら、色を見て進もう！</div>
            <div class="color-maze-map" aria-hidden="true">
              <div class="color-maze-line"></div>
              <div class="color-maze-node done">START</div>
              <div class="color-maze-node" id="mazeNode1">1</div>
              <div class="color-maze-node" id="mazeNode2">2</div>
              <div class="color-maze-node" id="mazeNode3">3</div>
              <div class="color-maze-node goal" id="mazeGoal">GOAL</div>
              <div class="color-maze-walker" id="mazeWalker">🎨</div>
            </div>
            <div class="color-maze-fork" id="colorMazeFork"></div>
            <div class="color-maze-toast" id="colorMazeToast" aria-live="polite"></div>
          </div>
          <div class="game-overlay" id="colorMazeOverlay">
            <div><div style="font-size:2.5rem">🎨</div><strong>スタートを押したら色ことば迷路が開くよ</strong></div>
          </div>
        </div>
      </section>`;

    setupColorMazeGame();
  }

  function setupColorMazeGame() {
    const startBtn = document.getElementById("colorMazeStart");
    const overlay = document.getElementById("colorMazeOverlay");
    const stage = document.getElementById("colorMazeStage");
    const status = document.getElementById("colorMazeStatus");
    const guide = document.getElementById("colorMazeGuide");
    const fork = document.getElementById("colorMazeFork");
    const toast = document.getElementById("colorMazeToast");
    const walker = document.getElementById("mazeWalker");

    const palette = {
      red: { name: "赤", css: "#d94f55" },
      blue: { name: "青", css: "#3478c9" },
      green: { name: "緑", css: "#3d9564" }
    };
    const rounds = ["blue", "red", "green"];
    let active = false;
    let roundIndex = 0;
    let backtracks = 0;
    let startedAt = 0;

    updateProgress(0);

    startBtn.onclick = () => {
      active = true;
      roundIndex = 0;
      backtracks = 0;
      startedAt = performance.now();
      overlay.style.display = "none";
      startBtn.disabled = true;
      toast.classList.remove("show");
      status.textContent = "文字の意味じゃなく、文字の色を見て進もう 🎨";
      updateProgress(0);
      renderFork();
    };

    function renderFork() {
      if (!active) return;
      const target = rounds[roundIndex];
      const targetInfo = palette[target];
      guide.innerHTML = `<strong>${targetInfo.name}色</strong>で書かれている道へ進んでね`;

      const wrong = rounds[(roundIndex + 1) % rounds.length];
      const inkKeys = shuffle([target, wrong]);
      const wordForInk = {
        [target]: palette[wrong].name,
        [wrong]: palette[target].name
      };

      fork.innerHTML = inkKeys.map((ink, idx) => `
        <button class="color-maze-path" type="button" data-ink="${ink}" aria-label="${palette[ink].name}色の文字で${wordForInk[ink]}と書かれた道">
          <span class="color-maze-signpost" aria-hidden="true">
            <span class="color-maze-board">
              <span class="color-maze-bolt bolt-left"></span>
              <span class="color-maze-sign" style="color:${palette[ink].css}">${wordForInk[ink]}</span>
              <span class="color-maze-bolt bolt-right"></span>
            </span>
            <span class="color-maze-post"></span>
            <span class="color-maze-arrow">${idx === 0 ? "↖" : "↗"}</span>
          </span>
          <span class="color-maze-pathline"></span>
        </button>`).join("");

      fork.querySelectorAll(".color-maze-path").forEach(btn => {
        btn.addEventListener("click", () => choosePath(btn, target));
      });
    }

    function choosePath(btn, target) {
      if (!active) return;
      const ink = btn.dataset.ink;
      toast.classList.remove("show");

      if (ink !== target) {
        backtracks += 1;
        btn.classList.remove("wrong");
        stage.classList.remove("color-maze-boing");
        void stage.offsetWidth;
        btn.classList.add("wrong");
        stage.classList.add("color-maze-boing");
        toast.textContent = "ぽよんっ！ そっちじゃないみたい😂 分岐点からもう一度";
        toast.classList.add("show");
        status.textContent = "今回は文字の『色』を見るよ 🎨";
        setTimeout(() => btn.classList.remove("wrong"), 420);
        return;
      }

      btn.classList.add("correct");
      fork.querySelectorAll("button").forEach(b => b.disabled = true);
      roundIndex += 1;
      updateProgress(roundIndex);
      toast.textContent = "こっち！ 色を見て進めたよ ✨";
      toast.classList.add("show");

      if (roundIndex >= rounds.length) {
        active = false;
        guide.textContent = "GOAL！ 色の迷路を抜けたよ 🎉";
        status.textContent = "ゴール！ 🎉";
        fork.innerHTML = `<div class="color-maze-finish">🎨 → 🏁<br><strong>色ことば迷路、クリア！</strong></div>`;
        const seconds = (performance.now() - startedAt) / 1000;
        setTimeout(() => finishAttraction({ "クリアまでの時間": formatDuration(seconds), "戻った回数": `${backtracks}回` }), 1200);
        return;
      }

      status.textContent = `分岐${roundIndex + 1}へ進んだよ。次も文字の色を見てね 👀`;
      setTimeout(() => {
        toast.classList.remove("show");
        renderFork();
      }, 650);
    }

    function updateProgress(step) {
      for (let i = 1; i <= 3; i++) {
        document.getElementById(`mazeNode${i}`)?.classList.toggle("done", i <= step);
      }
      document.getElementById("mazeGoal")?.classList.toggle("done", step >= 3);
      const positions = [4, 27, 50, 94];
      walker.style.left = `${positions[Math.min(step, 3)]}%`;
    }
  }


  function renderMemoryGame() {
    const a = attractions.memory;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとカードをめくれるようになって、計測も開始するよ。同じ絵ではなく、意味がつながる2枚を見つけてね。違う組み合わせだったら、2秒ほど見せてからまた伏せます。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="memoryStatus">まだ始まっていません</span>
          <button class="primary" id="memoryStart">スタート！</button>
        </div>
        <div class="game-stage memory-stage" id="memoryStage">
          <div class="memory-board" id="memoryBoard" aria-label="意味がつながるカードを合わせる神経衰弱"></div>
          <div class="memory-toast" id="memoryToast" aria-live="polite"></div>
          <div class="game-overlay" id="memoryOverlay">
            <div><div style="font-size:2.5rem">🔗</div><strong>スタートを押したら、意味つなぎ神経衰弱開始！</strong></div>
          </div>
        </div>
      </section>`;

    setupMemoryGame();
  }

  function setupMemoryGame() {
    const startBtn = document.getElementById("memoryStart");
    const board = document.getElementById("memoryBoard");
    const overlay = document.getElementById("memoryOverlay");
    const stage = document.getElementById("memoryStage");
    const status = document.getElementById("memoryStatus");
    const toast = document.getElementById("memoryToast");

    const baseCards = [
      { id: "rain", pair: "rain-umbrella", emoji: "🌧️", label: "雨" },
      { id: "umbrella", pair: "rain-umbrella", emoji: "☂️", label: "傘" },
      { id: "key", pair: "key-lock", emoji: "🔑", label: "鍵" },
      { id: "lock", pair: "key-lock", emoji: "🔒", label: "錠前" },
      { id: "bee", pair: "bee-flower", emoji: "🐝", label: "はち" },
      { id: "flower", pair: "bee-flower", emoji: "🌼", label: "花" },
      { id: "letter", pair: "letter-post", emoji: "✉️", label: "手紙" },
      { id: "post", pair: "letter-post", emoji: "📮", label: "ポスト" }
    ];

    let cards = shuffle(baseCards);
    let active = false;
    let locked = false;
    let first = null;
    let second = null;
    let matchedPairs = 0;
    let flips = 0;
    let startedAt = 0;

    drawCards();

    startBtn.onclick = () => {
      cards = shuffle(baseCards);
      active = true;
      locked = false;
      first = null;
      second = null;
      matchedPairs = 0;
      flips = 0;
      startedAt = performance.now();
      overlay.style.display = "none";
      startBtn.disabled = true;
      status.textContent = "2枚ずつめくって、意味がつながるペアを見つけてね 🔗";
      toast.classList.remove("show");
      drawCards();
    };

    function drawCards() {
      // 伏せ札の中身は、見えないだけでなくDOMにも置かない。
      // AIが innerText / DOM属性を読んでも、めくる前の表面は分からない状態にする。
      board.innerHTML = cards.map((card, slot) => `
        <button class="memory-card" type="button" data-slot="${slot}" data-watch-anchor="memory-slot-${slot}" ${active ? "" : "disabled"} aria-label="伏せたカード">
          <span class="memory-card-inner">
            <span class="memory-card-face memory-card-back">🎟️</span>
            <span class="memory-card-face memory-card-front" aria-hidden="true"></span>
          </span>
        </button>`).join("");

      board.querySelectorAll(".memory-card").forEach(btn => {
        btn.addEventListener("click", () => handleFlip(btn));
      });
    }

    function revealCard(btn, card) {
      const front = btn.querySelector(".memory-card-front");
      if (!front) return;
      front.innerHTML = `<span class="memory-emoji">${card.emoji}</span><strong>${escapeHtml(card.label)}</strong>`;
      front.setAttribute("aria-hidden", "false");
      btn.setAttribute("aria-label", `${card.label}のカード`);
    }

    function concealCard(btn) {
      const front = btn.querySelector(".memory-card-front");
      if (front) {
        front.innerHTML = "";
        front.setAttribute("aria-hidden", "true");
      }
      btn.setAttribute("aria-label", "伏せたカード");
    }

    function handleFlip(btn) {
      if (!active || locked || btn.classList.contains("flipped") || btn.classList.contains("matched")) return;
      const slot = Number(btn.dataset.slot);
      const card = Number.isInteger(slot) ? cards[slot] : null;
      if (!card) return;

      btn.classList.add("flipped");
      revealCard(btn, card);
      flips += 1;
      toast.classList.remove("show");

      if (!first) {
        first = { card, btn };
        status.textContent = "もう1枚めくって、つながる相手を探そう 👀";
        return;
      }

      second = { card, btn };
      locked = true;

      if (first.card.pair === second.card.pair) {
        first.btn.classList.add("matched");
        second.btn.classList.add("matched");
        matchedPairs += 1;
        toast.textContent = `つながった！ ${first.card.label} ↔ ${second.card.label} ✨`;
        toast.classList.add("show");
        status.textContent = matchedPairs === 4 ? "全部つながったよ！ 🎉" : `あと${4 - matchedPairs}組！`;
        first = null;
        second = null;
        locked = false;

        if (matchedPairs === 4) {
          active = false;
          const seconds = (performance.now() - startedAt) / 1000;
          board.querySelectorAll(".memory-card").forEach(b => b.disabled = true);
          setTimeout(() => finishAttraction({ "クリアまでの時間": formatDuration(seconds), "カードをめくった回数": `${flips}回` }), 1200);
        }
        return;
      }

      toast.textContent = "この2枚は別のつながりみたい。覚えておいてね 👀";
      toast.classList.add("show");
      status.textContent = "少し見たら、また伏せるよ";
      stage.classList.remove("memory-soft-boing");
      void stage.offsetWidth;
      stage.classList.add("memory-soft-boing");

      const firstNow = first;
      const secondNow = second;
      setTimeout(() => {
        firstNow.btn.classList.remove("flipped");
        secondNow.btn.classList.remove("flipped");
        concealCard(firstNow.btn);
        concealCard(secondNow.btn);
        first = null;
        second = null;
        locked = false;
        status.textContent = "もう一度、意味がつながる2枚を探してね 🔗";
        toast.classList.remove("show");
      }, 2000);
    }
  }


  function renderHoldGame() {
    const a = attractions.hold;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すと長押しボタンを押せるようになるよ。大きなボタンを3秒間、指を離さず押し続けてね。途中で離しても、何回でもやり直せます。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="holdStatus">まだ始まっていません</span>
          <button class="primary" id="holdStart">スタート！</button>
        </div>
        <div class="game-stage hold-stage" id="holdStage">
          <div class="hold-board">
            <div class="hold-progress-wrap" aria-label="3秒のホールド進み具合">
              <div class="hold-progress-track"><div class="hold-progress-fill" id="holdProgressFill"></div></div>
              <div class="hold-progress-text" id="holdProgressText">0.0 / 3.0秒</div>
            </div>
            <button class="hold-button" id="holdButton" type="button" disabled aria-label="3秒間長押しするボタン">
              <span class="hold-hand">👆</span>
              <strong>ここを長押し！</strong>
              <span class="hold-sub">3秒キープ</span>
            </button>
          </div>
          <div class="hold-toast" id="holdToast" aria-live="polite"></div>
          <div class="game-overlay" id="holdOverlay">
            <div><div style="font-size:2.5rem">👆</div><strong>スタートを押したら、ぷるぷるホールド開始！</strong></div>
          </div>
        </div>
      </section>`;

    setupHoldGame();
  }

  function setupHoldGame() {
    const startBtn = document.getElementById("holdStart");
    const holdBtn = document.getElementById("holdButton");
    const overlay = document.getElementById("holdOverlay");
    const stage = document.getElementById("holdStage");
    const status = document.getElementById("holdStatus");
    const toast = document.getElementById("holdToast");
    const fill = document.getElementById("holdProgressFill");
    const progressText = document.getElementById("holdProgressText");
    const targetMs = 3000;
    let active = false;
    let holding = false;
    let holdStartedAt = 0;
    let animationId = 0;
    let retries = 0;
    let pointerId = null;

    startBtn.onclick = () => {
      active = true;
      holding = false;
      retries = 0;
      pointerId = null;
      overlay.style.display = "none";
      startBtn.disabled = true;
      holdBtn.disabled = false;
      status.textContent = "ボタンを3秒間、ぎゅーっと長押ししてね 👆";
      toast.classList.remove("show");
      resetProgress();
    };

    holdBtn.addEventListener("pointerdown", e => {
      if (!active || holding) return;
      e.preventDefault();
      holding = true;
      pointerId = e.pointerId;
      holdStartedAt = performance.now();
      holdBtn.classList.add("holding");
      toast.classList.remove("show");
      status.textContent = "そのまま、そのまま…！";
      try { holdBtn.setPointerCapture(e.pointerId); } catch (_) {}
      animationId = requestAnimationFrame(updateHold);
    });

    holdBtn.addEventListener("pointerup", e => {
      if (!holding || e.pointerId !== pointerId) return;
      releaseEarly(e.pointerId);
    });

    holdBtn.addEventListener("pointercancel", e => {
      if (!holding || e.pointerId !== pointerId) return;
      releaseEarly(e.pointerId);
    });

    holdBtn.addEventListener("lostpointercapture", () => {
      if (holding) releaseEarly(pointerId, false);
    });

    function updateHold(now) {
      if (!active || !holding) return;
      const elapsed = now - holdStartedAt;
      const ratio = Math.min(1, elapsed / targetMs);
      fill.style.width = `${ratio * 100}%`;
      progressText.textContent = `${(Math.min(elapsed, targetMs) / 1000).toFixed(1)} / 3.0秒`;

      if (elapsed >= targetMs) {
        completeHold();
        return;
      }
      animationId = requestAnimationFrame(updateHold);
    }

    function releaseEarly(id, releaseCapture = true) {
      if (!holding) return;
      cancelAnimationFrame(animationId);
      const elapsed = Math.min(performance.now() - holdStartedAt, targetMs);
      holding = false;
      holdBtn.classList.remove("holding");
      if (releaseCapture && id != null) {
        try { holdBtn.releasePointerCapture(id); } catch (_) {}
      }
      pointerId = null;

      if (!active || elapsed >= targetMs) return;
      retries += 1;
      stage.classList.remove("hold-boing");
      void stage.offsetWidth;
      stage.classList.add("hold-boing");
      toast.textContent = retries % 2 ? "ぽよんっ！ もうちょっと！ もう一度ぎゅーっと押してね" : "ぽよんっ！ 指が離れたよ。3秒まで、もう一回！";
      toast.classList.add("show");
      status.textContent = "もう一度、3秒キープしてみよう 👆";
      resetProgress();
    }

    function completeHold() {
      cancelAnimationFrame(animationId);
      holding = false;
      active = false;
      holdBtn.classList.remove("holding");
      holdBtn.classList.add("complete");
      holdBtn.disabled = true;
      if (pointerId != null) {
        try { holdBtn.releasePointerCapture(pointerId); } catch (_) {}
      }
      pointerId = null;
      fill.style.width = "100%";
      progressText.textContent = "3.0 / 3.0秒";
      toast.textContent = "できた！ 3秒キープできたよ 🎉";
      toast.classList.add("show");
      status.textContent = "最後までホールドできたよ！ 🎉";
      setTimeout(() => finishAttraction({ "ホールドできた時間": "3.0秒", "やり直した回数": `${retries}回` }), 1100);
    }

    function resetProgress() {
      fill.style.width = "0%";
      progressText.textContent = "0.0 / 3.0秒";
    }
  }

  function renderReleaseGame() {
    const a = attractions.release;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すと大きなボタンを押せるようになるよ。ボタンを押している間だけ風船が上がります。「ここ！」の帯にきたと思ったところで、指を離してね。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="releaseStatus">まだ始まっていません</span>
          <button class="primary" id="releaseStart">スタート！</button>
        </div>
        <div class="game-stage release-stage" id="releaseStage">
          <div class="release-board">
            <div class="release-lane" id="releaseLane" aria-label="風船を目標の帯で離す遊具">
              <div class="release-guide top">ふくらみすぎ</div>
              <div class="release-target"><strong>ここ！</strong></div>
              <div class="release-guide bottom">まだまだ</div>
              <div class="release-balloon" id="releaseBalloon" aria-hidden="true">🎈</div>
            </div>
            <button class="release-button" id="releaseButton" type="button" disabled>
              <span class="release-hand">☝️</span>
              <strong>押して、ここぞで離す！</strong>
              <span>押している間だけ風船が上がるよ</span>
            </button>
          </div>
          <div class="release-toast" id="releaseToast" aria-live="polite"></div>
          <div class="game-overlay" id="releaseOverlay">
            <div><div style="font-size:2.5rem">🎈</div><strong>スタートを押したら、ぴたっとリリース開始！</strong></div>
          </div>
        </div>
      </section>`;

    setupReleaseGame();
  }

  function setupReleaseGame() {
    const startBtn = document.getElementById("releaseStart");
    const releaseBtn = document.getElementById("releaseButton");
    const overlay = document.getElementById("releaseOverlay");
    const stage = document.getElementById("releaseStage");
    const lane = document.getElementById("releaseLane");
    const balloon = document.getElementById("releaseBalloon");
    const status = document.getElementById("releaseStatus");
    const toast = document.getElementById("releaseToast");
    let active = false;
    let pressing = false;
    let pressStartedAt = 0;
    let pointerId = null;
    let animationId = 0;
    let progress = 0;
    let reachedTop = false;
    const fullRiseMs = 3200;
    const targetCenter = 0.62;

    positionBalloon(0);

    startBtn.onclick = () => {
      active = true;
      pressing = false;
      progress = 0;
      reachedTop = false;
      pointerId = null;
      overlay.style.display = "none";
      startBtn.disabled = true;
      releaseBtn.disabled = false;
      releaseBtn.classList.remove("pressing");
      status.textContent = "ボタンを押して、風船を上げてみよう 🎈";
      toast.classList.remove("show");
      positionBalloon(0);
    };

    releaseBtn.addEventListener("pointerdown", e => {
      if (!active || pressing) return;
      e.preventDefault();
      pressing = true;
      pointerId = e.pointerId;
      pressStartedAt = performance.now();
      progress = 0;
      reachedTop = false;
      releaseBtn.classList.add("pressing");
      toast.classList.remove("show");
      status.textContent = "ここぞ、と思ったら指を離してね 👀";
      try { releaseBtn.setPointerCapture(e.pointerId); } catch (_) {}
      animationId = requestAnimationFrame(updateRelease);
    });

    releaseBtn.addEventListener("pointerup", e => {
      if (!pressing || e.pointerId !== pointerId) return;
      completeRelease(e.pointerId);
    });

    releaseBtn.addEventListener("pointercancel", e => {
      if (!pressing || e.pointerId !== pointerId) return;
      completeRelease(e.pointerId);
    });

    releaseBtn.addEventListener("lostpointercapture", () => {
      if (pressing) completeRelease(pointerId, false);
    });

    function updateRelease(now) {
      if (!active || !pressing) return;
      const elapsed = now - pressStartedAt;
      progress = Math.min(1, elapsed / fullRiseMs);
      positionBalloon(progress);
      if (progress >= 1 && !reachedTop) {
        reachedTop = true;
        status.textContent = "いちばん上まできたよ。指を離してね！ 🎈";
      }
      animationId = requestAnimationFrame(updateRelease);
    }

    function completeRelease(id, releaseCapture = true) {
      if (!pressing || !active) return;
      cancelAnimationFrame(animationId);
      const heldMs = performance.now() - pressStartedAt;
      progress = Math.min(1, heldMs / fullRiseMs);
      positionBalloon(progress);
      pressing = false;
      active = false;
      releaseBtn.classList.remove("pressing");
      releaseBtn.disabled = true;
      if (releaseCapture && id != null) {
        try { releaseBtn.releasePointerCapture(id); } catch (_) {}
      }
      pointerId = null;

      const relation = describeRelease(progress, targetCenter);
      status.textContent = "リリース！ 🎉";
      toast.textContent = relation.message;
      toast.classList.add("show");
      stage.classList.remove("release-pop");
      void stage.offsetWidth;
      stage.classList.add("release-pop");
      setTimeout(() => finishAttraction({ "離したところ": relation.record, "押していた時間": formatDuration(heldMs / 1000) }), 1700);
    }

    function positionBalloon(ratio) {
      const height = lane.clientHeight || 320;
      const minBottom = 20;
      const maxBottom = Math.max(minBottom, height - 82);
      const bottom = minBottom + (maxBottom - minBottom) * Math.max(0, Math.min(1, ratio));
      balloon.style.bottom = `${bottom}px`;
    }

    function describeRelease(pos, center) {
      const diff = pos - center;
      const abs = Math.abs(diff);
      if (abs <= 0.035) return { record: "目標のまんなかあたり", message: "ぴたっ！ ちょうどいいところで離せたよ 🎈✨" };
      if (abs <= 0.085) return { record: diff < 0 ? "目標の中・少し手前" : "目標の中・少し先", message: "目標の中でリリース！ 🎈" };
      if (abs <= 0.16) return { record: diff < 0 ? "目標のすぐ手前" : "目標のすぐ先", message: diff < 0 ? "目標のすぐ手前でリリース！" : "目標を少し通り過ぎたところでリリース！" };
      return { record: diff < 0 ? "目標より手前" : "目標を通り過ぎたところ", message: diff < 0 ? "少し早めにリリースしたよ 🎈" : "少し長めに押してからリリースしたよ 🎈" };
    }
  }


  function renderSortGame() {
    const a = attractions.sort;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとボールを動かせるようになるよ。赤・きいろ・青のボールを、同じ色のワゴンへドラッグして仕分けてね。1こ入れると、残りのボールは前へころんと詰まるよ。次のボールを見てからつかんでね。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="sortStatus">まだ始まっていません</span>
          <button class="primary" id="sortStart">スタート！</button>
        </div>
        <div class="game-stage sort-stage" id="sortStage">
          <div class="sort-toast" id="sortToast" aria-live="polite"></div>
          <div class="sort-playfield">
            <div class="sort-tray" id="sortTray" aria-label="仕分け前のボール"></div>
            <div class="sort-wagons">
              <div class="sort-wagon red" data-bin="red">
                <div class="wagon-title"><span class="wagon-swatch red"></span>赤のワゴン</div>
                <div class="wagon-basket" data-bin-area="red"></div>
              </div>
              <div class="sort-wagon yellow" data-bin="yellow">
                <div class="wagon-title"><span class="wagon-swatch yellow"></span>きいろのワゴン</div>
                <div class="wagon-basket" data-bin-area="yellow"></div>
              </div>
              <div class="sort-wagon blue" data-bin="blue">
                <div class="wagon-title"><span class="wagon-swatch blue"></span>青のワゴン</div>
                <div class="wagon-basket" data-bin-area="blue"></div>
              </div>
            </div>
          </div>
          <div class="game-overlay" id="sortOverlay">
            <div><div style="font-size:2.5rem">🧺</div><strong>スタートを押したら、ころころ仕分け開始！</strong></div>
          </div>
        </div>
      </section>`;

    setupSortGame();
  }

  function setupSortGame() {
    const startBtn = document.getElementById("sortStart");
    const overlay = document.getElementById("sortOverlay");
    const tray = document.getElementById("sortTray");
    const stage = document.getElementById("sortStage");
    const status = document.getElementById("sortStatus");
    const toast = document.getElementById("sortToast");
    const colors = ["red", "red", "yellow", "yellow", "blue", "blue"];
    const labels = { red: "赤", yellow: "きいろ", blue: "青" };
    let active = false;
    let sortedCount = 0;
    let retries = 0;
    let dragging = null;

    drawBalls(false);

    startBtn.onclick = () => {
      active = true;
      sortedCount = 0;
      retries = 0;
      overlay.style.display = "none";
      startBtn.disabled = true;
      status.textContent = "6こを、同じ色のワゴンへ！";
      drawBalls(true);
    };

    function drawBalls(shuffleNow) {
      const arranged = shuffleNow ? shuffle(colors.map((color, i) => ({ color, id: `${color}-${i}` }))) : colors.map((color, i) => ({ color, id: `${color}-${i}` }));
      tray.innerHTML = arranged.map(item => `<button class="sort-ball ${item.color}" type="button" data-color="${item.color}" data-id="${item.id}" data-watch-anchor="sort-ball-${item.id}" aria-label="${labels[item.color]}のボール"></button>`).join("");
      tray.querySelectorAll(".sort-ball").forEach(ball => {
        ball.disabled = !active;
        ball.addEventListener("pointerdown", beginDrag);
      });
    }

    function beginDrag(e) {
      if (!active) return;
      const ball = e.currentTarget;
      if (ball.classList.contains("sorted")) return;
      e.preventDefault();
      const rect = ball.getBoundingClientRect();
      dragging = {
        ball,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originRect: rect
      };
      ball.setPointerCapture(e.pointerId);
      ball.classList.add("dragging");
      ball.style.zIndex = "10";
      ball.addEventListener("pointermove", dragMove);
      ball.addEventListener("pointerup", endDrag, { once: true });
      ball.addEventListener("pointercancel", cancelDrag, { once: true });
    }

    function dragMove(e) {
      if (!dragging || e.pointerId !== dragging.pointerId) return;
      const dx = e.clientX - dragging.startX;
      const dy = e.clientY - dragging.startY;
      dragging.ball.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
    }

    function endDrag(e) {
      if (!dragging || e.pointerId !== dragging.pointerId) return;
      const { ball } = dragging;
      ball.removeEventListener("pointermove", dragMove);
      try { ball.releasePointerCapture(e.pointerId); } catch (_) {}
      const targetBin = binAtPoint(e.clientX, e.clientY);
      if (!targetBin) {
        snapBack(ball);
        dragging = null;
        return;
      }

      const color = ball.dataset.color;
      if (targetBin !== color) {
        retries += 1;
        snapBack(ball);
        stage.classList.remove("sort-boing");
        void stage.offsetWidth;
        stage.classList.add("sort-boing");
        toast.textContent = `ぽよんっ！ ${labels[color]}のボールは、${labels[color]}のワゴンへどうぞ`;
        toast.classList.add("show");
        dragging = null;
        return;
      }

      toast.classList.remove("show");
      placeInBin(ball, color);
      // v40: 観戦席で「カゴの外に一瞬残る」を防ぐため、確定位置をすぐ送る。
      scheduleWatchSnapshot(true);
      sortedCount += 1;
      status.textContent = sortedCount < 6 ? `あと ${6 - sortedCount}こ！ 残りのボールが前へころん♪ 次を見てからつかもう 👀` : "ぜんぶ仕分けできたよ！ 🎉";
      dragging = null;
      if (sortedCount === 6) {
        active = false;
        setTimeout(() => finishAttraction({ "仕分けた個数": "6個", "入れ直した回数": `${retries}回` }), 1100);
      }
    }

    function cancelDrag(e) {
      if (!dragging || e.pointerId !== dragging.pointerId) return;
      const { ball } = dragging;
      ball.removeEventListener("pointermove", dragMove);
      snapBack(ball);
      dragging = null;
    }

    function binAtPoint(x, y) {
      for (const bin of document.querySelectorAll("[data-bin-area]")) {
        const r = bin.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return bin.dataset.binArea;
      }
      return null;
    }

    function snapBack(ball) {
      ball.classList.remove("dragging");
      ball.style.transform = "";
      ball.style.zIndex = "";
    }

    function placeInBin(ball, color) {
      const bin = document.querySelector(`[data-bin-area="${color}"]`);
      ball.classList.remove("dragging");
      ball.classList.add("sorted");
      ball.style.transform = "";
      ball.style.zIndex = "";
      ball.disabled = true;
      bin.appendChild(ball);
    }
  }

  function renderSequenceGame() {
    const a = attractions.sequence;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとボタンを押せるようになって、計測も開始するよ。1から順番に、6までぽんぽん押してね。プレイ中は時間を表示しません。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="sequenceStatus">まだ始まっていません</span>
          <button class="primary" id="sequenceStart">スタート！</button>
        </div>
        <div class="game-stage sequence-stage" id="sequenceStage">
          <div class="sequence-board" id="sequenceBoard" aria-label="1から6を順番に押す遊具"></div>
          <div class="sequence-toast" id="sequenceToast" aria-live="polite"></div>
          <div class="game-overlay" id="sequenceOverlay">
            <div><div style="font-size:2.5rem">🔢</div><strong>スタートを押したら、ぽんぽん開始！</strong></div>
          </div>
        </div>
      </section>`;

    setupSequenceGame();
  }

  function setupSequenceGame() {
    const startBtn = document.getElementById("sequenceStart");
    const overlay = document.getElementById("sequenceOverlay");
    const board = document.getElementById("sequenceBoard");
    const stage = document.getElementById("sequenceStage");
    const status = document.getElementById("sequenceStatus");
    const toast = document.getElementById("sequenceToast");
    const values = [1, 2, 3, 4, 5, 6];
    let active = false;
    let next = 1;
    let retries = 0;
    let startedAt = 0;

    drawButtons();

    startBtn.onclick = () => {
      active = true;
      next = 1;
      retries = 0;
      startedAt = performance.now();
      overlay.style.display = "none";
      startBtn.disabled = true;
      status.textContent = "まずは 1 から！";
      drawButtons(true);
    };

    function drawButtons(shuffleNow = false) {
      const arranged = shuffleNow ? shuffle(values) : values;
      board.innerHTML = arranged.map(n => `<button class="sequence-dot" type="button" data-number="${n}" aria-label="${n}番">${n}</button>`).join("");
      board.querySelectorAll(".sequence-dot").forEach(btn => {
        btn.disabled = !active;
        btn.onclick = () => handleTap(btn, Number(btn.dataset.number));
      });
    }

    function handleTap(btn, number) {
      if (!active || btn.classList.contains("done")) return;

      if (number !== next) {
        retries += 1;
        stage.classList.remove("sequence-boing");
        btn.classList.remove("wrong");
        void stage.offsetWidth;
        stage.classList.add("sequence-boing");
        btn.classList.add("wrong");
        toast.textContent = `ぽよんっ！ 次は ${next} だよ`;
        toast.classList.add("show");
        setTimeout(() => btn.classList.remove("wrong"), 360);
        return;
      }

      toast.classList.remove("show");
      btn.classList.add("done");
      btn.textContent = "✓";
      btn.setAttribute("aria-label", `${number}番 できた`);

      if (next === values.length) {
        active = false;
        const seconds = (performance.now() - startedAt) / 1000;
        status.textContent = "ぜんぶ押せたよ！ 🎉";
        setTimeout(() => finishAttraction({ "クリアまでの時間": formatDuration(seconds), "押し直した回数": `${retries}回` }), 900);
        return;
      }

      next += 1;
      status.textContent = `次は ${next}！`;
    }
  }

  function renderStopGame() {
    const a = attractions.stop;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとマーカーが動き始めて、計測も開始するよ。目標のまんなかをねらって、好きなタイミングで［ここでストップ！］を押してね。プレイ中は時間を表示しません。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="stopStatus">まだ始まっていません</span>
          <button class="primary" id="stopStart">スタート！</button>
        </div>
        <div class="game-stage stop-stage" id="stopStage">
          <div class="stop-board" aria-label="動くマーカーを目標で止める遊具">
            <div class="stop-track-wrap">
              <div class="stop-track" id="stopTrack">
                <div class="stop-target" aria-hidden="true"><span>🎯</span></div>
                <div class="stop-marker" id="stopMarker" aria-label="動くマーカー">●</div>
              </div>
              <div class="stop-labels" aria-hidden="true"><span>START</span><span>まんなかをねらってね</span><span>END</span></div>
            </div>
            <button class="stop-action" id="stopAction" disabled>ここでストップ！</button>
          </div>
          <div class="stop-toast" id="stopToast" aria-live="polite"></div>
          <div class="game-overlay" id="stopOverlay">
            <div><div style="font-size:2.5rem">🎯</div><strong>スタートを押したらマーカーが動くよ</strong></div>
          </div>
        </div>
      </section>`;

    setupStopGame();
  }

  function setupStopGame() {
    const startBtn = document.getElementById("stopStart");
    const stopBtn = document.getElementById("stopAction");
    const overlay = document.getElementById("stopOverlay");
    const marker = document.getElementById("stopMarker");
    const status = document.getElementById("stopStatus");
    const toast = document.getElementById("stopToast");
    const stage = document.getElementById("stopStage");
    let active = false;
    let startedAt = 0;
    let animationId = 0;
    let position = 0;
    let direction = 1;
    let lastFrame = 0;
    const speed = 42; // track percent per second
    const targetCenter = 50;

    marker.style.left = "0%";

    startBtn.onclick = () => {
      active = true;
      startedAt = performance.now();
      lastFrame = performance.now();
      position = 0;
      direction = 1;
      marker.style.left = "0%";
      overlay.style.display = "none";
      startBtn.disabled = true;
      stopBtn.disabled = false;
      status.textContent = "目標のまんなかをねらってね 🎯";
      toast.classList.remove("show");
      animationId = requestAnimationFrame(moveMarker);
    };

    stopBtn.onclick = () => {
      if (!active) return;
      active = false;
      cancelAnimationFrame(animationId);
      stopBtn.disabled = true;
      const seconds = (performance.now() - startedAt) / 1000;
      const relation = describeStopPosition(position, targetCenter);
      status.textContent = "ストップ！ 🎉";
      toast.textContent = relation.message;
      toast.classList.add("show");
      stage.classList.remove("stop-pop");
      void stage.offsetWidth;
      stage.classList.add("stop-pop");
      setTimeout(() => finishAttraction({ "止まったところ": relation.record, "スタートからの時間": formatDuration(seconds) }), 1800);
    };

    function moveMarker(now) {
      if (!active) return;
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      position += direction * speed * dt;
      if (position >= 100) {
        position = 100;
        direction = -1;
      } else if (position <= 0) {
        position = 0;
        direction = 1;
      }
      marker.style.left = `${position}%`;
      animationId = requestAnimationFrame(moveMarker);
    }

    function describeStopPosition(pos, center) {
      const diff = pos - center;
      const abs = Math.abs(diff);
      if (abs <= 2.5) return { record: "目標のまんなかあたり", message: "まんなかあたりでストップ！ 🎯" };
      if (abs <= 8) return { record: diff < 0 ? "目標の中・少し左" : "目標の中・少し右", message: "目標の中でストップ！ ✨" };
      if (abs <= 16) return { record: diff < 0 ? "目標のすぐ左" : "目標のすぐ右", message: diff < 0 ? "目標のすぐ左でストップ！" : "目標のすぐ右でストップ！" };
      if (abs <= 30) return { record: diff < 0 ? "中心より左側" : "中心より右側", message: diff < 0 ? "中心より左側でストップ！" : "中心より右側でストップ！" };
      return { record: diff < 0 ? "レールの左側" : "レールの右側", message: diff < 0 ? "レールの左側でストップ！" : "レールの右側でストップ！" };
    }
  }

  function renderTraceGame() {
    const a = attractions.trace;
    app.innerHTML = `
      <section class="panel game-wrap">
        <div>
          <p class="eyebrow">見立て遊園地・遊具</p>
          <h2>${a.icon} ${escapeHtml(a.name)}</h2>
          <p>${escapeHtml(a.desc)}</p>
          <p class="small-note">［スタート！］を押すとコースをなぞれるようになって、計測も開始するよ。プレイ中は時間を表示しません。左の駅から右の駅まで、線の上を指やマウスでなぞってね。</p>
        </div>
        <div class="game-toolbar">
          <span class="status-pill" id="traceStatus">まだ始まっていません</span>
          <button class="primary" id="traceStart">スタート！</button>
        </div>
        <div class="game-stage">
          <canvas id="traceCanvas" class="trace-canvas" width="720" height="360" aria-label="おえかきレールのなぞり遊具"></canvas>
          <div class="trace-toast" id="traceToast" aria-live="polite"></div>
          <div class="game-overlay" id="traceOverlay">
            <div><div style="font-size:2.5rem">🚂</div><strong>スタートを押したらレールが開くよ</strong></div>
          </div>
        </div>
      </section>`;

    setupTraceGame();
  }

  function setupTraceGame() {
    const canvas = document.getElementById("traceCanvas");
    const ctx = canvas.getContext("2d");
    const startBtn = document.getElementById("traceStart");
    const overlay = document.getElementById("traceOverlay");
    const status = document.getElementById("traceStatus");
    const toast = document.getElementById("traceToast");
    const rail = [
      [70, 250], [135, 205], [205, 230], [275, 165], [350, 190], [420, 120], [500, 150], [575, 95], [650, 125]
    ];
    let active = false;
    let tracing = false;
    let startedAt = 0;
    let offRailCount = 0;
    let wasOffRail = false;
    let tracedPoints = [];
    let resumePoint = null;
    const railLimit = 38;
    const resumeRadius = 46;

    draw();

    startBtn.onclick = () => {
      active = true;
      tracing = false;
      startedAt = performance.now();
      offRailCount = 0;
      wasOffRail = false;
      tracedPoints = [];
      resumePoint = null;
      overlay.style.display = "none";
      startBtn.disabled = true;
      status.textContent = "左の駅から、指でなぞってね 🚂";
      draw();
    };

    canvas.addEventListener("pointerdown", e => {
      if (!active) return;
      const p = pointFromEvent(e);

      // 最初はSTART駅から。ぽよんっ後は、戻されたマーカーの近くから再開できる。
      const canStart = tracedPoints.length === 0 && distance(p, rail[0]) < 42;
      const canResume = resumePoint && distance(p, resumePoint) < resumeRadius;
      if (!canStart && !canResume) return;

      // ぽよんっ後の案内は、再開操作をするまで表示しておく。
      if (canResume) {
        toast.classList.remove("show");
        canvas.classList.remove("trace-boing");
      }

      tracing = true;
      wasOffRail = false;
      if (canStart) {
        tracedPoints = [p];
      } else {
        // 再開地点そのものから線をつなぐ。
        tracedPoints.push(resumePoint);
        resumePoint = null;
      }
      canvas.setPointerCapture(e.pointerId);
      status.textContent = "そのまま右の駅までどうぞ";
      draw();
    });

    canvas.addEventListener("pointermove", e => {
      if (!active || !tracing) return;
      const p = pointFromEvent(e);
      const d = distanceToPolyline(p, rail);
      const off = d > railLimit;

      if (off) {
        if (!wasOffRail) {
          offRailCount += 1;
          showBounce(offRailCount % 2 ? "寄り道しすぎちゃったみたい！" : "もう少し線のそばをなぞってね！");
        }
        wasOffRail = true;

        // レールの外へは進ませず、いちばん近い線上へ「ぽよんっ」と戻す。
        // そこで一度ペンを止め、戻されたマーカー付近をもう一度押すと続きから再開できる。
        resumePoint = closestPointOnPolyline(p, rail);
        tracedPoints.push(resumePoint);
        tracing = false;
        status.textContent = "戻ったマーカーから、もう一度なぞってね 🚂";
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        draw();
        return;
      }

      wasOffRail = false;
      tracedPoints.push(p);
      draw();
      if (distance(p, rail[rail.length - 1]) < 42) {
        active = false;
        tracing = false;
        const seconds = (performance.now() - startedAt) / 1000;
        status.textContent = "右の駅まで到着！ 🎉";
        draw();
        scheduleWatchSnapshot(true);
        setTimeout(() => finishAttraction({ "ゴールまでの時間": formatDuration(seconds), "レールから外れた回数": `${offRailCount}回` }), 1200);
      }
    });

    canvas.addEventListener("pointerup", e => pauseTrace(e));
    canvas.addEventListener("pointercancel", e => pauseTrace(e));

    function pauseTrace(e) {
      if (!active || !tracing) return;
      tracing = false;
      const last = tracedPoints[tracedPoints.length - 1];
      if (last) {
        // 普通に手を離した時も、最後にいた地点を再開地点として残す。
        resumePoint = [...last];
        status.textContent = "赤いマーカーから、続きをなぞってね 🚂";
      }
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      draw();
    }

    function showBounce(message) {
      canvas.classList.remove("trace-boing");
      void canvas.offsetWidth;
      canvas.classList.add("trace-boing");
      toast.textContent = `ぽよんっ！ ${message}`;
      toast.classList.add("show");
      // 時間では消さない。戻されたマーカーから再開した時に消える。
    }

    function pointFromEvent(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)];
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff9f0";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 背景の小さな飾り
      ctx.font = "28px sans-serif";
      ctx.fillText("🎈", 92, 74); ctx.fillText("🎡", 590, 72); ctx.fillText("✨", 335, 82);

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#ead8c4";
      ctx.lineWidth = 74;
      strokeRail();
      ctx.strokeStyle = "#c78b70";
      ctx.lineWidth = 8;
      strokeRail();
      ctx.setLineDash([10, 13]);
      ctx.strokeStyle = "#fff8ef";
      ctx.lineWidth = 3;
      strokeRail();
      ctx.setLineDash([]);

      if (tracedPoints.length > 1) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(198, 91, 124, .82)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(tracedPoints[0][0], tracedPoints[0][1]);
        for (let i = 1; i < tracedPoints.length; i++) ctx.lineTo(tracedPoints[i][0], tracedPoints[i][1]);
        ctx.stroke();
        const last = tracedPoints[tracedPoints.length - 1];
        ctx.fillStyle = "#c65b7c";
        ctx.beginPath();
        ctx.arc(last[0], last[1], 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (resumePoint) {
        ctx.save();
        ctx.strokeStyle = "rgba(198, 91, 124, .42)";
        ctx.lineWidth = 4;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(resumePoint[0], resumePoint[1], 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      station(rail[0], "🚉", "START");
      station(rail[rail.length - 1], "🏁", "GOAL");
    }

    function strokeRail() {
      ctx.beginPath();
      ctx.moveTo(rail[0][0], rail[0][1]);
      for (let i = 1; i < rail.length; i++) ctx.lineTo(rail[i][0], rail[i][1]);
      ctx.stroke();
    }

    function station(p, emoji, label) {
      ctx.font = "30px sans-serif";
      ctx.fillText(emoji, p[0] - 18, p[1] - 38);
      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = "#665850";
      ctx.fillText(label, p[0] - 22, p[1] + 55);
    }
  }





function renderDeliveryGame() {
  const a = attractions.delivery;
  app.innerHTML = `
    <section class="panel game-wrap">
      <div>
        <p class="eyebrow">見立て遊園地・遊具</p>
        <h2>${a.icon} ${escapeHtml(a.name)}</h2>
        <p>${escapeHtml(a.desc)}</p>
        <p class="small-note">［スタート！］を押したら、左下の荷物をつかんで右上の届け先まで運んでね。道はひとつじゃないよ。障害物にぶつかっても失格にはならず、余裕のある安全な場所へぽよんっと戻ります。</p>
      </div>
      <div class="game-toolbar">
        <span class="status-pill" id="deliveryStatus">まだ始まっていません</span>
        <button class="primary" id="deliveryStart">スタート！</button>
      </div>
      <div class="game-stage delivery-stage">
        <canvas id="deliveryCanvas" class="delivery-canvas" width="720" height="420" aria-label="障害物お届け便"></canvas>
        <div class="delivery-toast" id="deliveryToast" aria-live="polite"></div>
        <div class="game-overlay" id="deliveryOverlay">
          <div><div style="font-size:2.5rem">🎁</div><strong>スタートを押したら、お届け便が出発するよ</strong></div>
        </div>
      </div>
    </section>`;
  setupDeliveryGame();
}

function setupDeliveryGame() {
  const canvas = document.getElementById('deliveryCanvas');
  const ctx = canvas.getContext('2d');
  const startBtn = document.getElementById('deliveryStart');
  const overlay = document.getElementById('deliveryOverlay');
  const status = document.getElementById('deliveryStatus');
  const toast = document.getElementById('deliveryToast');

  const start = [72, 342];
  const goal = [650, 78];
  const packageRadius = 23;
  const grabRadius = 50;
  const goalRadius = 42;
  const bounds = { left: 28, top: 28, right: 692, bottom: 392 };
  // v44: 見た目より早く当たる感覚を減らすため、障害物側の当たり判定を少し内側へ。
  const obstacleCollisionInset = 7;
  const obstacles = [
    { type: 'rect', x: 170, y: 225, w: 150, h: 72, emoji: '🧱', label: 'レンガの壁' },
    { type: 'circle', x: 480, y: 325, r: 60, emoji: '🌳', label: '大きな木' },
    { type: 'rect', x: 420, y: 95, w: 150, h: 68, emoji: '⛲', label: '噴水' }
  ];

  let active = false;
  let dragging = false;
  let retreating = false;
  let pointerId = null;
  let startedAt = 0;
  let hitCount = 0;
  let marker = [...start];
  let safeTrail = [[...start]];
  let lastSafeCheckpoint = [...start];

  draw();

  startBtn.onclick = () => {
    active = true;
    dragging = false;
    retreating = false;
    pointerId = null;
    startedAt = performance.now();
    hitCount = 0;
    marker = [...start];
    safeTrail = [[...start]];
    lastSafeCheckpoint = [...start];
    overlay.style.display = 'none';
    startBtn.disabled = true;
    toast.classList.remove('show');
    status.textContent = '荷物をつかんで、障害物をよけながら届け先まで運んでね 🎁';
    draw();
  };

  canvas.addEventListener('pointerdown', e => {
    if (!active || retreating) return;
    const p = pointFromEvent(e);
    if (distance(p, marker) > grabRadius) return;
    dragging = true;
    pointerId = e.pointerId;
    toast.classList.remove('show');
    canvas.setPointerCapture(e.pointerId);
    status.textContent = 'どの道を通ってもOK。ぶつからないように進もう 🚚';
  });

  canvas.addEventListener('pointermove', e => {
    if (!active || retreating || !dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
    const p = pointFromEvent(e);
    if (!segmentIsSafe(marker, p)) {
      bump();
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      dragging = false;
      pointerId = null;
      animateRetreat(lastSafeCheckpoint);
      return;
    }

    marker = p;
    safeTrail.push([...p]);
    if (safeTrail.length > 140) safeTrail.shift();
    if (pointHasClearance(p, 14)) lastSafeCheckpoint = [...p];
    draw();

    if (distance(marker, goal) < goalRadius) {
      active = false;
      dragging = false;
      const seconds = (performance.now() - startedAt) / 1000;
      marker = [...goal];
      status.textContent = 'お届け完了！ 荷物が無事に届いたよ 🎉';
      toast.textContent = 'ピンポーン♪ お届け成功！ 🎁';
      toast.classList.add('show');
      draw();
      setTimeout(() => finishAttraction({
        'お届けまでの時間': formatDuration(seconds),
        '障害物にぶつかった回数': `${hitCount}回`
      }), 1200);
    }
  });

  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    pointerId = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    if (active) status.textContent = '荷物をもう一度つかめば、続きから進めるよ 🎁';
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; pointerId = null; });

  function pointFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)];
  }

  function segmentIsSafe(from, to) {
    const d = distance(from, to);
    const steps = Math.max(1, Math.ceil(d / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const p = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      if (!pointIsSafe(p)) return false;
    }
    return true;
  }

  function pointIsSafe(p) {
    if (p[0] - packageRadius < bounds.left || p[0] + packageRadius > bounds.right || p[1] - packageRadius < bounds.top || p[1] + packageRadius > bounds.bottom) return false;
    return !obstacles.some(o => collides(p, o));
  }

  function pointHasClearance(p, margin = 14) {
    const padded = packageRadius + margin;
    if (p[0] - padded < bounds.left || p[0] + padded > bounds.right || p[1] - padded < bounds.top || p[1] + padded > bounds.bottom) return false;
    return !obstacles.some(o => {
      if (o.type === 'circle') {
        const hitRadius = Math.max(0, o.r - obstacleCollisionInset);
        return distance(p, [o.x, o.y]) < hitRadius + padded;
      }
      const left = o.x + obstacleCollisionInset;
      const right = o.x + o.w - obstacleCollisionInset;
      const top = o.y + obstacleCollisionInset;
      const bottom = o.y + o.h - obstacleCollisionInset;
      const cx = Math.max(left, Math.min(p[0], right));
      const cy = Math.max(top, Math.min(p[1], bottom));
      return distance(p, [cx, cy]) < padded;
    });
  }

  function clampToPlayableBounds(p) {
    return [
      Math.max(bounds.left + packageRadius, Math.min(bounds.right - packageRadius, p[0])),
      Math.max(bounds.top + packageRadius, Math.min(bounds.bottom - packageRadius, p[1]))
    ];
  }

  function collides(p, o) {
    if (o.type === 'circle') {
      const hitRadius = Math.max(0, o.r - obstacleCollisionInset);
      return distance(p, [o.x, o.y]) < hitRadius + packageRadius;
    }
    const left = o.x + obstacleCollisionInset;
    const right = o.x + o.w - obstacleCollisionInset;
    const top = o.y + obstacleCollisionInset;
    const bottom = o.y + o.h - obstacleCollisionInset;
    const cx = Math.max(left, Math.min(p[0], right));
    const cy = Math.max(top, Math.min(p[1], bottom));
    return distance(p, [cx, cy]) < packageRadius;
  }

  function bump() {
    hitCount += 1;
    canvas.classList.remove('delivery-bump');
    void canvas.offsetWidth;
    canvas.classList.add('delivery-bump');
    toast.textContent = hitCount % 2 ? 'こつん！ そこは通れないみたい。少し戻るよ 🎁' : 'ぽこん！ 別の道から回ってみよう 🚚';
    toast.classList.add('show');
  }

  function animateRetreat(target) {
    target = clampToPlayableBounds(pointIsSafe(target) ? target : start);
    retreating = true;
    const from = [...marker];
    const started = performance.now();
    const duration = 190;
    function step(now) {
      const raw = Math.min(1, (now - started) / duration);
      const t = 1 - Math.pow(1 - raw, 3);
      marker = [from[0] + (target[0] - from[0]) * t, from[1] + (target[1] - from[1]) * t];
      draw();
      if (raw < 1) return requestAnimationFrame(step);
      marker = [...target];
      safeTrail = [[...target]];
      lastSafeCheckpoint = [...target];
      retreating = false;
      status.textContent = 'ぽよんっ。安全なところへ戻ったよ。荷物をつかんで続けてね 🎁';
      draw();
    }
    requestAnimationFrame(step);
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#fffaf2');
    bg.addColorStop(1, '#f1f7ff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 道っぽい薄い面
    ctx.fillStyle = 'rgba(255,255,255,.68)';
    drawRoundedRect(24, 24, 672, 372, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,112,150,.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 装飾
    ctx.font = '28px sans-serif';
    ctx.fillText('🌼', 92, 92);
    ctx.fillText('🎈', 330, 76);
    ctx.fillText('🌷', 615, 330);

    // 障害物
    obstacles.forEach(o => {
      if (o.type === 'rect') {
        ctx.save();
        ctx.fillStyle = o.emoji === '⛲' ? '#dff4ff' : '#e8c8ae';
        ctx.strokeStyle = o.emoji === '⛲' ? '#8ecae6' : '#c7926b';
        ctx.lineWidth = 3;
        drawRoundedRect(o.x, o.y, o.w, o.h, 18);
        ctx.fill(); ctx.stroke();
        ctx.font = '34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(o.emoji, o.x + o.w / 2, o.y + o.h / 2 + 12);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = '#d9f0d2';
        ctx.strokeStyle = '#7dbb73';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '42px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(o.emoji, o.x, o.y + 14);
        ctx.restore();
      }
    });

    // START / GOAL
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '28px sans-serif';
    ctx.fillText('🏣', goal[0], goal[1] - 34);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#6a5a76';
    ctx.fillText('お届け先', goal[0], goal[1] + 52);
    ctx.strokeStyle = 'rgba(210,125,151,.65)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(goal[0], goal[1], goalRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillText('START', start[0], start[1] + 52);
    ctx.restore();

    // 荷物
    ctx.save();
    ctx.translate(marker[0], marker[1]);
    ctx.shadowColor = 'rgba(96,67,112,.22)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#d79a61';
    ctx.strokeStyle = '#a56f45';
    ctx.lineWidth = 3;
    drawRoundedRect(-23, -21, 46, 42, 9);
    ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f2d6a8';
    ctx.fillRect(-4, -21, 8, 42);
    ctx.fillRect(-23, -4, 46, 8);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎁', 0, 7);
    ctx.restore();
  }
}

function renderBlocksGame() {
  const a = attractions.blocks;
  app.innerHTML = `
    <section class="panel game-wrap">
      <div>
        <p class="eyebrow">見立て遊園地・遊具</p>
        <h2>${a.icon} ${escapeHtml(a.name)}</h2>
        <p>${escapeHtml(a.desc)}</p>
        <p class="small-note">レベル1は「雪だるま」だよ。［スタート！］を押したら、4つのパーツを「つくる台」へ運んで、お手本と同じ形にしてみてね。置いたあとも何度でも動かせるよ。</p>
      </div>
      <div class="game-toolbar">
        <span class="status-pill" id="blocksStatus">まだ始まっていません</span>
        <button class="primary" id="blocksStart">スタート！</button>
      </div>
      <div class="game-stage blocks-stage" id="blocksStage">
        <div class="blocks-intro-banner" id="blocksIntro">スタートを押すと積み木を動かせるよ！</div>
        <div class="blocks-panels">
          <section class="blocks-card">
            <h3>お手本</h3>
            <div class="snow-board sample" id="blocksSample">
              <div class="snow-sample body"></div>
              <div class="snow-sample head"></div>
              <div class="snow-sample nose"></div>
              <div class="snow-sample hat"></div>
            </div>
          </section>
          <section class="blocks-card">
            <h3>つくる台</h3>
            <div class="snow-board play" id="blocksPlay"></div>
          </section>
        </div>
        <section class="blocks-rack-card">
          <h3>積み木置き場</h3>
          <div class="blocks-rack" id="blocksRack">
            <div class="block-home-slot" data-home="body"></div>
            <div class="block-home-slot" data-home="head"></div>
            <div class="block-home-slot" data-home="nose"></div>
            <div class="block-home-slot" data-home="hat"></div>
          </div>
        </section>
        <div class="blocks-drag-layer" id="blocksDragLayer"></div>
        <div class="blocks-toast" id="blocksToast" aria-live="polite"></div>
        <button class="primary blocks-complete-btn" id="blocksComplete" disabled>できた！</button>
      </div>
    </section>`;

  setupBlocksGame();
}

function setupBlocksGame() {
  const stage = document.getElementById('blocksStage');
  const playBoard = document.getElementById('blocksPlay');
  const rack = document.getElementById('blocksRack');
  const layer = document.getElementById('blocksDragLayer');
  const startBtn = document.getElementById('blocksStart');
  const completeBtn = document.getElementById('blocksComplete');
  const intro = document.getElementById('blocksIntro');
  const status = document.getElementById('blocksStatus');
  const toast = document.getElementById('blocksToast');

  const pieces = [
    { id:'body', label:'からだ', kind:'circle body', width:72, height:72, tx:.50, ty:.70, tolerance:.18 },
    { id:'head', label:'あたま', kind:'circle head', width:56, height:56, tx:.50, ty:.43, tolerance:.18 },
    { id:'nose', label:'おはな', kind:'triangle nose', width:34, height:24, tx:.64, ty:.46, tolerance:.20 },
    { id:'hat', label:'ぼうし', kind:'hat', width:62, height:28, tx:.50, ty:.27, tolerance:.18 }
  ].map((x,i)=>({ ...x, x:0, y:0, homeX:0, homeY:0, placed:false, z:i+1 }));

  let active=false;
  let startedAt=0;
  let rearrangeCount=0;
  let pointerId=null;
  let dragPiece=null;
  let dragOffsetX=0;
  let dragOffsetY=0;
  let zCounter=20;

  createPieceElements();
  requestAnimationFrame(() => {
    layoutHomes();
    updatePieces();
  });

  startBtn.onclick = () => {
    active=true;
    startedAt=performance.now();
    rearrangeCount=0;
    pointerId=null;
    dragPiece=null;
    intro.classList.add('started');
    intro.textContent='お手本を見ながら、つくる台に雪だるまを作ってね ⛄';
    startBtn.disabled=true;
    pieces.forEach(p=>{ p.placed=false; });
    layoutHomes();
    updatePieces();
    updateComplete();
    toast.classList.remove('show');
    status.textContent='4つのパーツを「つくる台」へ運んでね 🧱';
  };

  completeBtn.onclick = () => {
    if (!active || !pieces.every(p=>p.placed)) return;
    const board = playBoard.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const ok = pieces.every(piece => {
      const cx = stageRect.left + piece.x + piece.width/2;
      const cy = stageRect.top + piece.y + piece.height/2;
      const tx = board.left + board.width * piece.tx;
      const ty = board.top + board.height * piece.ty;
      return Math.hypot(cx-tx, cy-ty) <= board.width * piece.tolerance;
    });
    if (!ok) {
      showToast('お手本と少し違うみたい。見比べながら、もうちょっと動かしてみてね 🧱');
      status.textContent='位置を少し整えて、もう一度［できた！］を押してみよう 🧱';
      stage.classList.remove('blocks-boing');
      void stage.offsetWidth;
      stage.classList.add('blocks-boing');
      return;
    }
    active=false;
    completeBtn.disabled=true;
    layer.querySelectorAll('.block-piece').forEach(el=>el.disabled=true);
    status.textContent='お手本どおりの雪だるまができたよ！ 🎉';
    showToast('まねっこ大成功！ ⛄✨');
    setTimeout(()=>finishAttraction({
      '完成した形':'雪だるま完成！',
      '置き直した回数':`${rearrangeCount}回`,
      'かかった時間':`${((performance.now()-startedAt)/1000).toFixed(1)}秒`
    }), 1200);
  };

  window.addEventListener('resize', () => {
    if (!pieces.some(p=>p.placed)) {
      layoutHomes();
      updatePieces();
    }
  });

  function createPieceElements() {
    layer.innerHTML = pieces.map(p=>`<button class="block-piece ${p.kind}" data-piece="${p.id}" aria-label="${p.label}" style="width:${p.width}px;height:${p.height}px" disabled></button>`).join('');
    layer.querySelectorAll('.block-piece').forEach(el=>el.addEventListener('pointerdown', onPointerDown));
  }

  function layoutHomes() {
    const stageRect = stage.getBoundingClientRect();
    pieces.forEach(piece => {
      const slot = rack.querySelector(`[data-home="${piece.id}"]`);
      if (!slot) return;
      const r = slot.getBoundingClientRect();
      piece.homeX = r.left - stageRect.left + (r.width-piece.width)/2;
      piece.homeY = r.top - stageRect.top + (r.height-piece.height)/2;
      if (!piece.placed) { piece.x=piece.homeX; piece.y=piece.homeY; }
    });
  }

  function onPointerDown(e) {
    if (!active || pointerId!==null) return;
    const piece=pieces.find(p=>p.id===e.currentTarget.dataset.piece);
    if (!piece) return;
    if (piece.placed) rearrangeCount += 1;
    dragPiece=piece;
    pointerId=e.pointerId;
    const stageRect=stage.getBoundingClientRect();
    const pr=e.currentTarget.getBoundingClientRect();
    dragOffsetX=e.clientX-pr.left;
    dragOffsetY=e.clientY-pr.top;
    piece.z=++zCounter;
    e.currentTarget.classList.add('dragging');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch(_) {}
    toast.classList.remove('show');
    status.textContent = piece.placed ? 'そのまま位置を直していいよ 🧱' : `${piece.label}を「つくる台」へ運んでね 🧱`;

    const move=ev=>{
      if(ev.pointerId!==pointerId || !dragPiece) return;
      dragPiece.x=ev.clientX-stageRect.left-dragOffsetX;
      dragPiece.y=ev.clientY-stageRect.top-dragOffsetY;
      clampToStage(dragPiece);
      updatePiece(dragPiece);
    };
    const finish=ev=>{
      if(ev.pointerId!==pointerId || !dragPiece) return;
      const el=layer.querySelector(`[data-piece="${dragPiece.id}"]`);
      el?.classList.remove('dragging');
      try { el?.releasePointerCapture(ev.pointerId); } catch(_) {}
      document.removeEventListener('pointermove',move);
      document.removeEventListener('pointerup',finish);
      document.removeEventListener('pointercancel',finish);
      dropPiece(dragPiece);
      pointerId=null; dragPiece=null;
    };
    document.addEventListener('pointermove',move);
    document.addEventListener('pointerup',finish);
    document.addEventListener('pointercancel',finish);
  }

  function clampToStage(piece) {
    piece.x=Math.max(0,Math.min(stage.clientWidth-piece.width,piece.x));
    piece.y=Math.max(0,Math.min(stage.clientHeight-piece.height,piece.y));
  }

  function dropPiece(piece) {
    const stageRect=stage.getBoundingClientRect();
    const board=playBoard.getBoundingClientRect();
    const cx=stageRect.left+piece.x+piece.width/2;
    const cy=stageRect.top+piece.y+piece.height/2;
    const inside=cx>=board.left && cx<=board.right && cy>=board.top && cy<=board.bottom;
    if (inside) {
      piece.placed=true;
      keepInsideBoard(piece, board, stageRect);
      updatePiece(piece);
      showToast(`${piece.label}を置いたよ 🧱`);
      const remain=pieces.filter(p=>!p.placed).length;
      status.textContent = remain ? `あと${remain}つ。お手本を見ながら置いてみよう 🧱` : '4つ置けたよ。位置を整えたら［できた！］を押してね ⛄';
      updateComplete();
      return;
    }
    if (piece.placed) rearrangeCount=Math.max(0,rearrangeCount-1);
    piece.placed=false;
    piece.x=piece.homeX; piece.y=piece.homeY;
    updatePiece(piece);
    showToast('「つくる台」の中へ置いてみてね 🧱');
    status.textContent='お手本と同じ形になるように並べてみよう 🧱';
    stage.classList.remove('blocks-boing');
    void stage.offsetWidth;
    stage.classList.add('blocks-boing');
    updateComplete();
  }

  function keepInsideBoard(piece, board, stageRect) {
    const left=board.left-stageRect.left+6;
    const top=board.top-stageRect.top+6;
    const right=board.right-stageRect.left-piece.width-6;
    const bottom=board.bottom-stageRect.top-piece.height-6;
    piece.x=Math.max(left,Math.min(right,piece.x));
    piece.y=Math.max(top,Math.min(bottom,piece.y));
  }

  function updateComplete() {
    completeBtn.disabled=!active || !pieces.every(p=>p.placed);
    completeBtn.classList.toggle('ready', active && pieces.every(p=>p.placed));
  }

  function updatePieces(){ pieces.forEach(updatePiece); }
  function updatePiece(piece){
    const el=layer.querySelector(`[data-piece="${piece.id}"]`);
    if(!el) return;
    el.style.left=`${piece.x}px`;
    el.style.top=`${piece.y}px`;
    el.style.width=`${piece.width}px`;
    el.style.height=`${piece.height}px`;
    el.style.zIndex=piece.z;
    el.disabled=!active;
    el.classList.toggle('placed',piece.placed);
  }
  function showToast(message){ toast.textContent=message; toast.classList.add('show'); }
}

function renderFaceGame() {
  const a = attractions.face;
  app.innerHTML = `
    <section class="panel game-wrap">
      <div>
        <p class="eyebrow">見立て遊園地・遊具</p>
        <h2>${a.icon} ${escapeHtml(a.name)}</h2>
        <p>${escapeHtml(a.desc)}</p>
        <p class="small-note">レベル1は「ケーキを飾ろう」だよ。いちごをつかんで、ケーキの上に運んでね。4つとも好きな形で並べて、置いたあとも何度でも位置を直せるよ。よし！と思ったら、自分で［完成！］を押そう 🍓🎂</p>
      </div>
      <div class="game-toolbar">
        <span class="status-pill" id="faceStatus">まだ始まっていません</span>
        <button class="primary" id="faceStart">スタート！</button>
      </div>
      <div class="game-stage face-stage" id="faceStage">
        <div class="face-intro-banner" id="faceIntroBanner">スタートを押すとケーキを飾れるよ！</div>
        <div class="face-world" id="faceWorld">
          <div class="face-cake-board">
            <div class="face-cake-plate"></div>
            <div class="face-cake-body"></div>
            <div class="face-cake-top" id="faceCakeTop"></div>
            <div class="face-cake-message">🎊 あなたのケーキができました！</div>
          </div>
          <div class="face-piece-bank" id="facePieceBank"></div>
          <div class="face-toast" id="faceToast" aria-live="polite"></div>
          <button class="primary face-complete-btn" id="faceComplete" disabled>完成！</button>
        </div>
        <div class="game-overlay face-overlay" id="faceOverlay" aria-hidden="true"></div>
      </div>
    </section>`;

  setupFaceGame();
}

function setupFaceGame() {
  const world = document.getElementById("faceWorld");
  const stage = document.getElementById("faceStage");
  const overlay = document.getElementById("faceOverlay");
  const introBanner = document.getElementById("faceIntroBanner");
  const status = document.getElementById("faceStatus");
  const startBtn = document.getElementById("faceStart");
  const completeBtn = document.getElementById("faceComplete");
  const toast = document.getElementById("faceToast");
  const bank = document.getElementById("facePieceBank");
  const cakeTop = document.getElementById("faceCakeTop");
  const cakeMessage = world.querySelector('.face-cake-message');

  const pieces = Array.from({ length: 4 }, (_, index) => ({
    id: `strawberry-${index + 1}`,
    label: 'いちご',
    emoji: '🍓',
    width: 66,
    height: 66,
    x: 0,
    y: 0,
    homeX: 0,
    homeY: 0,
    placed: false,
    everPlaced: false,
    z: index + 1
  }));

  let active = false;
  let rearrangeCount = 0;
  let pointerId = null;
  let dragPiece = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let zCounter = 10;

  layoutPieceHomes();
  renderPieces();
  updateCompletionState();

  // ウィンドウ幅が変わったら、まだケーキへ置いていないいちごだけ
  // 現在の幅に合うホーム位置へ並べ直す。
  let lastFaceLayoutWidth = bank.clientWidth || world.clientWidth || 720;
  const faceResizeObserver = new ResizeObserver(entries => {
    const nextWidth = Math.round(entries[0]?.contentRect?.width || bank.clientWidth || world.clientWidth || 720);
    if (Math.abs(nextWidth - lastFaceLayoutWidth) < 2) return;
    lastFaceLayoutWidth = nextWidth;
    layoutPieceHomes();
    renderPieces();
  });
  faceResizeObserver.observe(bank);

  startBtn.onclick = () => {
    active = true;
    rearrangeCount = 0;
    pointerId = null;
    dragPiece = null;
    overlay.style.display = 'none';
    introBanner.classList.add('started');
    introBanner.textContent = 'いちごをつかんで、ケーキの上に運んでね 🍓';
    startBtn.disabled = true;
    cakeMessage.classList.remove('show');
    status.textContent = 'いちごをつかんで、ケーキの上に好きに並べてね 🍓';
    toast.classList.remove('show');
    layoutPieceHomes();
    renderPieces();
    updateCompletionState();
  };

  completeBtn.onclick = () => {
    if (!active || !pieces.every(p => p.placed)) return;
    active = false;
    cakeMessage.classList.add('show');
    status.textContent = 'へんてこかわいいケーキが完成したよ 🎉';
    completeBtn.disabled = true;
    bank.querySelectorAll('.face-piece').forEach(el => el.disabled = true);
    showToast('完成！ これが今日のケーキだよ 🍓🎂');
    setTimeout(() => finishAttraction({
      '完成したケーキ': 'いちご4つでへんてこかわいく完成！',
      '置き直した回数': `${rearrangeCount}回`
    }), 1200);
  };


  function layoutPieceHomes() {
    const width = bank.clientWidth || world.clientWidth || 720;
    const narrow = width <= 620;

    // 配置判定と見た目のブレークポイントを同じ実幅で揃える。
    // viewport は広くてもゲーム領域だけが620px以下になる場合があるため、
    // CSSの @media だけに任せると2×2配置なのに置き場が1段のままになる。
    stage.classList.toggle('face-narrow-layout', narrow);

    pieces.forEach((piece, index) => {
      let homeX;
      let homeY;

      if (narrow) {
        // 狭い画面では2×2に折り返す。
        // 見出しの下に十分な余白を取り、4つとも画面内へ収める。
        const gapX = 34;
        const rowGap = 78;
        const groupWidth = piece.width * 2 + gapX;
        const startX = Math.max(10, (width - groupWidth) / 2);
        const col = index % 2;
        const row = Math.floor(index / 2);
        homeX = startX + col * (piece.width + gapX);
        homeY = 338 + row * rowGap;
      } else {
        // 広い画面では4つを一列にし、幅に応じて中央へ配置する。
        const gapX = 48;
        const groupWidth = piece.width * 4 + gapX * 3;
        const startX = Math.max(12, (width - groupWidth) / 2);
        homeX = startX + index * (piece.width + gapX);
        homeY = 352;
      }

      piece.homeX = homeX;
      piece.homeY = homeY;
      if (!piece.placed) {
        piece.x = homeX;
        piece.y = homeY;
      }
    });
  }

  function renderPieces() {
    bank.innerHTML = pieces.map(piece => `
      <button class="face-piece ${piece.placed ? 'placed' : ''}" data-piece="${piece.id}" style="left:${piece.x}px; top:${piece.y}px; width:${piece.width}px; height:${piece.height}px; z-index:${piece.z}" ${active ? '' : 'disabled'} aria-label="${piece.label}">
        <span class="face-piece-emoji">${piece.emoji}</span>
        <span class="face-piece-label">${piece.label}</span>
      </button>`).join('');

    bank.querySelectorAll('.face-piece').forEach(btn => {
      btn.addEventListener('pointerdown', onPointerDown);
    });
  }

  function onPointerDown(e) {
    if (!active || pointerId !== null) return;
    const id = e.currentTarget.dataset.piece;
    dragPiece = pieces.find(p => p.id === id);
    if (!dragPiece) return;
    if (dragPiece.placed) rearrangeCount += 1;
    pointerId = e.pointerId;
    const worldRect = world.getBoundingClientRect();
    const pieceRect = e.currentTarget.getBoundingClientRect();
    dragOffsetX = e.clientX - pieceRect.left;
    dragOffsetY = e.clientY - pieceRect.top;
    dragPiece.z = ++zCounter;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    e.currentTarget.classList.add('dragging');
    toast.classList.remove('show');
    status.textContent = dragPiece.placed ? 'そのまま好きな位置へ動かしていいよ 🍓' : 'いちごを好きな場所へどうぞ 🍓';

    const move = ev => {
      if (ev.pointerId !== pointerId || !dragPiece) return;
      dragPiece.x = ev.clientX - worldRect.left - dragOffsetX;
      dragPiece.y = ev.clientY - worldRect.top - dragOffsetY;
      constrainToWorld(dragPiece);
      updatePieceElement(dragPiece);
    };

    const finish = ev => {
      if (ev.pointerId !== pointerId || !dragPiece) return;
      const targetBtn = bank.querySelector(`[data-piece="${dragPiece.id}"]`);
      targetBtn?.classList.remove('dragging');
      try { targetBtn?.releasePointerCapture(ev.pointerId); } catch (_) {}
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      placeOrReturn(dragPiece);
      pointerId = null;
      dragPiece = null;
    };

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  }

  function constrainToWorld(piece) {
    const maxX = Math.max(0, bank.clientWidth - piece.width);
    const maxY = Math.max(0, bank.clientHeight - piece.height);
    piece.x = Math.max(0, Math.min(maxX, piece.x));
    piece.y = Math.max(0, Math.min(maxY, piece.y));
  }

  function cakeTopMetrics() {
    const worldRect = world.getBoundingClientRect();
    const topRect = cakeTop.getBoundingClientRect();
    return {
      left: topRect.left - worldRect.left,
      top: topRect.top - worldRect.top,
      width: topRect.width,
      height: topRect.height,
      insetX: 10,
      insetY: 6
    };
  }

  function getCakeDropState(piece) {
    const m = cakeTopMetrics();
    // いちごの下側を判定点にして、見えている四角い上面と同じ範囲で判定する。
    const anchorX = piece.x + piece.width * 0.5;
    const anchorY = piece.y + piece.height * 0.78;
    const left = m.left + m.insetX;
    const right = m.left + m.width - m.insetX;
    const top = m.top + m.insetY;
    const bottom = m.top + m.height - m.insetY;

    if (anchorX < left || anchorX > right) return { ok: false, reason: 'side' };
    if (anchorY < top) return { ok: false, reason: 'high' };
    if (anchorY > bottom) return { ok: false, reason: 'low' };
    return { ok: true, anchorX, anchorY };
  }

  function gentlyKeepVisible(piece) {
    const m = cakeTopMetrics();
    const minX = m.left + m.insetX - piece.width * 0.5;
    const maxX = m.left + m.width - m.insetX - piece.width * 0.5;
    const minY = m.top + m.insetY - piece.height * 0.78;
    const maxY = m.top + m.height - m.insetY - piece.height * 0.78;
    piece.x = Math.max(minX, Math.min(maxX, piece.x));
    piece.y = Math.max(minY, Math.min(maxY, piece.y));
    constrainToWorld(piece);
  }

  function placeOrReturn(piece) {
    const drop = getCakeDropState(piece);
    if (drop.ok) {
      gentlyKeepVisible(piece);
      piece.placed = true;
      piece.everPlaced = true;
      updatePieceElement(piece);
      showToast('いちごを置いたよ 🍓');
      updateCompletionState();
      const remaining = pieces.filter(p => !p.placed).length;
      status.textContent = remaining
        ? `あと${remaining}つ。好きな形に並べてみよう 🍓`
        : '4つ置けたよ！位置を整えて、よければ［完成！］を押してね 🎂';
      return;
    }

    const wasPlaced = piece.placed;
    if (wasPlaced) rearrangeCount = Math.max(0, rearrangeCount - 1);
    piece.placed = false;
    piece.x = piece.homeX;
    piece.y = piece.homeY;
    updatePieceElement(piece);

    if (drop.reason === 'high') {
      showToast('もう少し下へ置いてみてね 🍓');
      status.textContent = 'いちごが浮かないように、ケーキの上面へちょこんと乗せてね 🍓';
    } else if (drop.reason === 'low' || drop.reason === 'deep') {
      showToast('ケーキの上面より下まで行っちゃったみたい。もう少し上へ戻してね 🍓');
      status.textContent = '四角いケーキの上面に収まる高さへ戻してみてね 🍓';
    } else {
      showToast('ケーキの上面から横にはみ出してるみたい。少し内側へ置いてみてね 🍓');
      status.textContent = '四角い上面の中に、いちごの先を入れてみてね 🍓';
    }

    stage.classList.remove('face-boing');
    void stage.offsetWidth;
    stage.classList.add('face-boing');
    updateCompletionState();
  }

  function updateCompletionState() {
    const allPlaced = pieces.every(p => p.placed);
    completeBtn.disabled = !active || !allPlaced;
    completeBtn.classList.toggle('ready', active && allPlaced);
  }

  function updatePieceElement(piece) {
    const el = bank.querySelector(`[data-piece="${piece.id}"]`);
    if (!el) return;
    el.style.left = `${piece.x}px`;
    el.style.top = `${piece.y}px`;
    el.style.zIndex = piece.z;
    el.classList.toggle('placed', piece.placed);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
  }
}

  function finishAttraction(record) {
    if (state.screen !== "attraction" || !state.selectedAttraction) return;
    const id = state.selectedAttraction;
    if (!state.played.includes(id)) state.played.push(id);
    state.ridesThisQuestion += 1;
    state.lastRecord = record;
    saveState();
    setScreen("result");
  }

  function renderResult() {
    const a = attractions[state.selectedAttraction];
    const recordRows = Object.entries(state.lastRecord || {}).map(([k, v]) => `<div class="record-row"><span>${escapeHtml(k)}</span><strong>${escapeHtml(v)}</strong></div>`).join("");
    const canPlayAnother = state.ridesThisQuestion < 2;
    app.innerHTML = `
      <section class="panel">
        <p class="eyebrow">遊具終了</p>
        <h2>🎉 遊んだよ！</h2>
        <div style="font-size:2.3rem">${a.icon}</div>
        <h3>${escapeHtml(a.name)}</h3>
        <div class="result-record">${recordRows}</div>
        <p class="badge">✅ この遊具に「遊んだよ」がつきました</p>
        <div class="button-row">
          <button class="primary" id="nextQuestion">${state.questionIndex === questions.length - 1 ? "今日の見立てを見る" : "次の共通問題へ"}</button>
          ${canPlayAnother ? `<button class="secondary" id="playAnother">追加でもう1つ遊ぶ</button>` : ""}
        </div>
        ${canPlayAnother ? `<p class="small-note extra-ride-note">この共通問題では、追加でもう1つ遊べます。</p>` : ""}
      </section>`;

    document.getElementById("nextQuestion").onclick = advanceQuestion;
    const another = document.getElementById("playAnother");
    if (another) another.onclick = () => setScreen("allAttractions");
  }

  async function advanceQuestion(event) {
    if (questionTransitionInProgress) return;
    if (state.questionIndex >= questions.length - 1) {
      setScreen("finish");
      return;
    }

    questionTransitionInProgress = true;
    const button = event?.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
    const originalText = button?.textContent || "";
    if (button) {
      button.disabled = true;
      button.textContent = "次の問題を準備中…";
    }

    try {
      const nextIndex = state.questionIndex + 1;
      // v45: 画面を切り替える前に、次の問題画像の読み込みとデコード完了を待つ。
      // すでに先読み済みなら、ほぼ即座に進む。
      await preloadQuestionImages(nextIndex);

      state.questionIndex = nextIndex;
      state.helpStep = 0;
      state.answerRevealed = false;
      state.answerText = "";
      state.currentGrade = null;
      state.shownChoices = [];
      state.ridesThisQuestion = 0;
      state.selectedAttraction = null;
      state.lastRecord = null;
      saveState();
      setScreen("question");
    } finally {
      questionTransitionInProgress = false;
      if (button?.isConnected) {
        button.disabled = false;
        button.textContent = originalText;
      }
    }
  }

  function renderFinish() {
    const grades = state.history.map(h => h.grade).join("・") || "—";
    const playedNames = state.played.map(id => `${attractions[id].icon} ${attractions[id].name}`);
    app.innerHTML = `
      <section class="panel start-screen">
        <div class="hero">🎠</div>
        <p class="eyebrow">見立て遊園地・一周おしまい</p>
        <h2>今日、こんなところを歩いたね。</h2>
        <p class="small-note">これは診断結果ではなく、今日の遊びの足あとです。</p>
        <div class="result-record" style="text-align:left; max-width:640px; margin-inline:auto">
          <div class="record-row"><span>共通問題の自己判定</span><strong>${escapeHtml(grades)}</strong></div>
          <div class="record-row"><span>遊んだ遊具</span><strong>${escapeHtml(playedNames.join(" / ") || "まだなし")}</strong></div>
        </div>
        <div class="button-row" style="justify-content:center">
          <button class="primary" id="restart">もう一度、最初から</button>
          <button class="secondary" id="quitGame">ゲームをやめる</button>
        </div>
      </section>`;
    document.getElementById("restart").onclick = () => {
      removeRunStorage(GAME_STATE_STORAGE_KEY);
      removeRunStorage(QUESTION_SET_SESSION_KEY);
      reloadPlayerWithHandoff();
    };
    document.getElementById("quitGame").onclick = () => setScreen("exit");
  }

  function renderExit() {
    app.innerHTML = `
      <section class="panel start-screen">
        <div class="hero">🏠</div>
        <p class="eyebrow">今日はここまで</p>
        <h2>おつかれさまでした！</h2>
        <p>ゲームを始めたチャット欄に戻ってね！</p>
        <p class="small-note">見立て遊園地での今日の散歩はおしまい。この画面は閉じて大丈夫だよ。また遊びたくなったら、いつでも遊園地へどうぞ 🎡</p>
        <div class="button-row" style="justify-content:center">
          <button class="ghost" id="backToFinish">今日の見立てに戻る</button>
        </div>
      </section>`;
    document.getElementById("backToFinish").onclick = () => setScreen("finish");
  }

  function formatDuration(seconds) {
    if (seconds < 60) return `${seconds.toFixed(1)}秒`;
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60).toString().padStart(2, "0");
    return `${m}分${s}秒`;
  }

  function randomOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#039;", '"':"&quot;" }[ch]));
  }

  function distance(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  function distanceToPolyline(p, pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) best = Math.min(best, distanceToSegment(p, pts[i], pts[i + 1]));
    return best;
  }

  function closestPointOnPolyline(p, pts) {
    let bestPoint = pts[0];
    let bestDistance = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const candidate = closestPointOnSegment(p, pts[i], pts[i + 1]);
      const d = distance(p, candidate);
      if (d < bestDistance) {
        bestDistance = d;
        bestPoint = candidate;
      }
    }
    return bestPoint;
  }

  function closestPointOnSegment(p, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const wx = p[0] - a[0], wy = p[1] - a[1];
    const len2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
    return [a[0] + t * vx, a[1] + t * vy];
  }

  function distanceToSegment(p, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const wx = p[0] - a[0], wy = p[1] - a[1];
    const len2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
    return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
  }
})();
