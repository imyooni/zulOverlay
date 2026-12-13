
const streamerId = 26422; // y= 33022 , z = 26422
let requestStatus = null;
let currentSong = []
let currentSongType = 'normal';
let brb = false
let zName = null;
let statusSpeed = config.statusSpeed;
let liveLearns = config.livelearns;
const newDays = 15;

const style = document.createElement('style');
style.textContent = `
  * {
    user-select: none !important;
    -webkit-user-select: none !important;
    -moz-user-select: none !important;
    -ms-user-select: none !important;
  }
`;

const Month = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(new Date()));

document.head.appendChild(style);
document.addEventListener('DOMContentLoaded', () => {
  if (Month === 12 || Month === 1) {
    document.querySelector('.xmasImageSub').style.display = 'block';
    document.querySelector('.xmasImageSong').style.display = 'block';
  }
  changeOverlayImages()
  checkStatus(true)

  updateQueue();
  setInterval(updateQueue, 3000);
  // setInterval(cycleInfoText, 5000); (not used)
  animateStatus();
  window.addEventListener('resize', animateStatus);
});


function changeOverlayImages() {
  const theme = (Month === 12 || Month === 1) ? 'xmas' : 'default';

  const images = {
    default: {
      subtitles: { image: 'images/subtitles.png' },
      userName: { image: 'images/username.png' },
      userNameColor: { image: 'images/username_mask.png' },
      zulImage: { image: 'images/normal.gif' }
    },
    xmas: {
      subtitles: { image: 'images/xmas/subtitles.png' },
      userName: { image: 'images/xmas/username.png' },
      userNameColor: { image: 'images/xmas/username_mask.png' },
      zulImage: { image: 'images/xmas/normal.gif' }
    },

    halloween: {
      subtitles: { image: 'images/halloween/subtitles.png' },
      zulImage: { image: 'images/halloween/normal.gif' }
    }
  };

  for (const [selector, settings] of Object.entries(images[theme])) {
    const element = document.querySelector(`.${selector}`);
    if (selector === 'userNameColor') {
      element.style.maskImage = `url('${settings.image}')`;
      element.style.webkitMaskImage = `url('${settings.image}')`;
    } else {
      element.style.backgroundImage = `url('${settings.image}')`;
    }
    if (settings.width) element.style.width = settings.width;
    if (settings.height) element.style.height = settings.height;
  }
}


let overlaySocket;

function connectOverlay() {
  overlaySocket = new WebSocket('wss://zuljanim.onrender.com');

  overlaySocket.onopen = () => {
    console.log('WebSocket connected');

    overlaySocket.send(JSON.stringify({
      type: 'chatter-overlay'
    }));
  };

  overlaySocket.onmessage = (event) => {

    try {
      const message = JSON.parse(event.data);

      if (message.type === 'chatters-update') {
        updateChatterList(message.data);
      }

    } catch (error) {
      console.error('Invalid WebSocket message:', error);
    }
  };

  overlaySocket.onerror = (error) => {
    console.error('WebSocket error:', error);
  };

  overlaySocket.onclose = () => {
    console.log('WebSocket disconnected. Reconnecting...');
    setTimeout(connectOverlay, 3000);
  };
}

connectOverlay();


const TREE_WIDTH = 239 + 30;
const TREE_HEIGHT = 323 - 35;

const CHATTER_WIDTH = 65;
const CHATTER_HEIGHT = 65;
const CHATTER_GAP = 8;

let validChatterPositions = [];

function detectTreePositions() {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = './images/xmas/xmas_tree.png';

  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = TREE_WIDTH;
    canvas.height = TREE_HEIGHT;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, TREE_WIDTH, TREE_HEIGHT);

    const imageData = ctx.getImageData(
      0, 0, TREE_WIDTH, TREE_HEIGHT
    );

    const pixels = imageData.data;
    validChatterPositions = [];

    function isOpaqueArea(x, y) {
      const left = Math.round(x - CHATTER_WIDTH / 2);
      const top = Math.round(y - CHATTER_HEIGHT / 2);

      for (let py = top; py < top + CHATTER_HEIGHT; py += 5) {
        for (let px = left; px < left + CHATTER_WIDTH; px += 5) {
          if (
            px < 0 || py < 0 ||
            px >= TREE_WIDTH || py >= TREE_HEIGHT
          ) return false;

          const alpha = pixels[(py * TREE_WIDTH + px) * 4 + 3];

          if (alpha < 200) return false;
        }
      }

      return true;
    }

    for (let y = 30; y < TREE_HEIGHT; y += 5) {
      for (let x = 35; x < TREE_WIDTH - 35; x += 5) {
        if (isOpaqueArea(x, y)) {
          validChatterPositions.push({ x, y });
        }
      }
    }

    randomizeChatterPositions();
  };
}

function randomizeChatterPositions() {
    const container = document.querySelector('.chatters');
    if (!container || !validChatterPositions.length) return;

    const items = [...container.querySelectorAll('.chatter')];
    const positions = [...validChatterPositions];

    for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    const selected = [];

    for (const pos of positions) {
        const overlaps = selected.some(p => {
            return (
                Math.abs(pos.x - p.x) < CHATTER_WIDTH + CHATTER_GAP &&
                Math.abs(pos.y - p.y) < CHATTER_HEIGHT + CHATTER_GAP
            );
        });

        if (!overlaps) selected.push(pos);

        if (selected.length >= items.length) break;
    }

    items.forEach((item, index) => {
        if (!selected[index]) {
            item.style.display = 'none';
            return;
        }
        const CHATTER_OFFSET_X = -30;
        item.style.display = 'flex';
        item.style.left = `${selected[index].x + CHATTER_OFFSET_X}px`;
        item.style.top = `${selected[index].y}px`;
    });
}

detectTreePositions();

document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'l') {
    randomizeChatterPositions();
  }
});

const MAX_CHATTERS = 5;
const CHATTER_FADE_TIME = 600;
const CHATTER_PAGE_TIME = 6000;

let allChatters = [];
let currentChatterPage = 0;
let chatterRotationTimer = null;

const XMAS_COLORS = [
  '#ff4d4d',
  '#00d68f',
  '#ffd700',
  '#ffffff',
  '#ff8c42',
  '#ff69b4',
  '#4dd2ff'
];

function renderChatterGroup() {
  const container = document.querySelector('.chatters');
  if (!container) return;

  container.querySelectorAll('.chatter').forEach(el => el.remove());

  const start = currentChatterPage * MAX_CHATTERS;
  const group = allChatters.slice(start, start + MAX_CHATTERS);

  group.forEach(chatter => {
    const item = document.createElement('div');
    item.className = 'chatter';
    item.style.opacity = '0';
    const style = chatter.style || 'normal';

    const img = document.createElement('img');
    img.src = chatter.profilePic;
    img.className = 'chatter-avatar';

    img.onerror = () => {
      img.onerror = null;
      img.src = 'https://static-cdn.jtvnw.net/user-default-pictures-uv/de130ab0-def7-11e9-b668-784f43822e80-profile_image-300x300.png';
    };

    const name = document.createElement('span');
    name.textContent = chatter.username;


    const randomColor = XMAS_COLORS[
      Math.floor(Math.random() * XMAS_COLORS.length)
    ];

    name.style.color = randomColor;

    if (style === 'special') {
      item.classList.add('chatter--special');
      item.style.setProperty('--special-color', randomColor);
    }


    item.appendChild(img);
    item.appendChild(name);
    container.appendChild(item);
  });

  randomizeChatterPositions();

  container.offsetHeight;

  requestAnimationFrame(() => {
    container.querySelectorAll('.chatter').forEach(item => {
      item.style.opacity = '1';
    });
  });
}

function rotateChatters() {
  const container = document.querySelector('.chatters');
  if (!container) return;

  const items = container.querySelectorAll('.chatter');

  items.forEach(item => {
    item.style.opacity = '0';
  });

  setTimeout(() => {
    const totalPages = Math.ceil(allChatters.length / MAX_CHATTERS);

    currentChatterPage = (currentChatterPage + 1) % totalPages;

    renderChatterGroup();

  }, CHATTER_FADE_TIME);
}

function updateChatterList(chatters) {
  allChatters = chatters || [];
  currentChatterPage = 0;

  clearInterval(chatterRotationTimer);
  chatterRotationTimer = null;

  renderChatterGroup();

  if (allChatters.length > MAX_CHATTERS) {
    chatterRotationTimer = setInterval(
      rotateChatters,
      CHATTER_PAGE_TIME
    );
  }
}


function animateStatus() {
  const status = document.querySelector('.status');
  const start = -status.offsetWidth;
  const end = window.innerWidth;
  const distance = end - start;
  const speed = statusSpeed;
  const duration = (distance / speed) * 1000;
  status.style.animation = 'none';
  void status.offsetWidth;
  status.style.animation = `slideRight ${duration}ms linear infinite`;
}

async function updateQueue() {
  try {
    const [queueResponse, requestsResponse] = await Promise.all([
      fetch("https://zuljanim.onrender.com/api/songlist-queue"),
      fetch("https://zuljanim.onrender.com/api/songlist-queue-status")
    ]);

    const queueData = await queueResponse.json();
    const requestsData = await requestsResponse.json();

    if (!queueResponse.ok) {
      console.error("Queue error:", queueData);
      return;
    }

    if (!requestsResponse.ok) {
      console.error("Requests status error:", requestsData);
      return;
    }

    updateQueueSuccess(
      queueData,
      requestsData.requestsActive
    );

  } catch (err) {
    console.error("Failed to fetch queue or status:", err);
  }
}

function checkStatus(status) {
  const statusContainer = document.querySelector('.status-text');
  const statusImage = document.querySelector('.status');
  let colors;
  let newText;
  let image;
  if (status) {
    colors = ['#00FF00', '#39FF14', '#66FF66']
    newText = `${config.requestStatus[0]}<br>${config.requestStatus[1]}`
    if (Month === 12 || Month === 1) {
      image = 'images/xmas/status_open.gif'
    } else {
      image = 'images/status_open.gif'
    }
  } else {
    colors = ['#FF0000', '#FF4C4C', '#FF7373']
    newText = `${config.requestStatus[2]}<br>${config.requestStatus[3]}`
    if (Month === 12 || Month === 1) {
      image = 'images/xmas/status_closed.gif'
    } else {
      image = 'images/status_closed.gif'
    }
  }
  if (statusContainer.innerHTML !== newText) {
    statusImage.style.backgroundImage = `url(${image})`;
    statusContainer.innerHTML = newText;
    statusContainer.style.color = colors[0];
    statusContainer.style.textShadow =
      `0 0 6px ${colors[0]},` +
      `0 0 12px ${colors[0]},` +
      `0 0 20px ${colors[1]},` +
      `0 0 30px ${colors[2]}`;
  }
}

function toRGB(color) {
  const el = document.createElement("div");
  el.style.color = color;
  document.body.appendChild(el);
  const rgb = getComputedStyle(el).color;
  document.body.removeChild(el);
  return rgb;
}

function isSongNew(date) {
  const createdDate = new Date(date);
  const now = new Date();
  const diffMs = now - createdDate;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays < newDays
}

function updateQueueSuccess(data, requestStatus) {
  const userName = document.querySelector('.userName');
  const userNameColor = document.querySelector('.userNameColor');
  const userNameText = document.querySelector('.userNameText');
  const songTitle = document.querySelector('.songTitle');
  const songArtist = document.querySelector('.songArtist');
  const songType = document.querySelector('.songType');
  const zImage = document.querySelector('.zulImage');
  let newSongType = 'normal';

  const zuldesc = config.zulRandomNames;

  checkStatus(requestStatus);

  let queue = [];

  if (data.playing) {
    queue = [data.playing];
  }

  if (!queue.length) {
    if (currentSongType != 'empty') {
      userName.style.visibility = 'hidden';
      userNameColor.style.visibility = 'hidden';
      songType.innerHTML = '';
      currentSongType = 'empty';

      if (Month === 12 || Month === 1) {
        zImage.style.backgroundImage = `url(images/xmas/normal.gif)`;
      } else {
        zImage.style.backgroundImage = `url(images/normal.gif)`;
      }


      songTitle.innerHTML = config.songRequest[0];
      songArtist.innerHTML = config.songRequest[1];


      if (Month === 12 || Month === 1) {
        songTitle.style.color = '#82ff82';
        songTitle.style.textShadow =
          '0 0 2px #000, 0 0 6px #006400, 0 0 12px #228B22';

        songArtist.style.color = '#ff5e7e';
        songArtist.style.textShadow =
          '0 0 2px #000, 0 0 6px #8B0000, 0 0 12px #DC143C';
      } else {
        songTitle.style.color = 'white';
        songArtist.style.color = 'white';

        const defaultShadow =
          '0 0 2px #000, 0 0 6px #FFFACD, 0 0 12px #FFD700, 0 0 16px #FFFFE0';

        songTitle.style.textShadow = defaultShadow;
        songArtist.style.textShadow = defaultShadow;
      }
    }

    return;
  }

  const current = queue[0];
  const request = current.requests?.[0];

  const name =
    request?.name ||
    request?.user?.username ||
    '';

  let requestedBy = name;

  if (!requestedBy || requestedBy === 'zuljanim' || requestedBy === 'zulja') {
    if (!zName) {
      zName = zuldesc[Math.floor(Math.random() * zuldesc.length)];
    }

    requestedBy = zName;
  } else {
    if (/\bfor\b/i.test(requestedBy)) {
      requestedBy = `Requested ${requestedBy}`;
    } else {
      requestedBy = `Requested by ${requestedBy}`;
    }

    zName = null;
  }

  /*
   * SONG DATA
   */
  let songNote = ""
  if (current.songId === null) {
    songNote = current.requests?.[0].requestText || current.note || "";
  } else {
    songNote = current.note
  }

  if (current.songId === null) {
    if (songNote === 'brb') {
      if (!brb) {
        zImage.style.backgroundImage = `url(images/brb.gif)`;
        songID = [config.brbDesc[0], config.brbDesc[1]];
        brb = true;
        newSongType = 'brb';

        userName.style.visibility = 'hidden';
        userNameColor.style.visibility = 'hidden';
      }
    } else {
      songID = [
        current.nonlistTitle || '',
        current.nonlistArtist || '---'
      ];
    }
  } else {
    songID = [current.song.title, current.song.artist];
  }

  songTitle.innerHTML = songID[0];
  songArtist.innerHTML = songID[1];

  /*
   * NAME COLOR
   */

  let nameColor = '#6495ED';

  if (['imyooni', 'yooni', '유니', 'yuni', 'me'].includes(name)) {
    nameColor = '#FFA500';
  }

  if (['zuljanim', 'zulja', 'ㅈ'].includes(name)) {
    nameColor = '#FF69B4';
  }

  /*
   * NOTE TYPES
   */

  const notes = {
    practice: [
      '#00FA9A',
      '#32FFB8',
      '#50FFCD',
      `${config.practiceText[0]}<br>${config.practiceText[1]}`
    ],

    ll: [
      '#BA55D3',
      '#D288FF',
      '#E0B3FF',
      `${config.livelearnText[0]}<br>${config.livelearnText[1]}`
    ],

    new: [
      '#FFD700',
      '#FFE066',
      '#FFF3B0',
      `${config.newSongText[0]}<br>${config.newSongText[1]}`
    ],

    brb: [
      '#00ffddff',
      '#47f9ffff',
      '#80fff9ff',
      `${config.brbText[0]}<br>${config.brbText[1]}`
    ]
  };

  /*
   * NEW SONG
   */

  let newSong = false;

  if (current.song) {
    newSong = isSongNew(current.song.createdAt);
  }

  /*
   * NOTE KEY
   */

  let noteKey;

  if (songNote === 'practice') {
    noteKey = 'practice';
  } else {
    noteKey = newSong ? 'new' : songNote;
  }

  const [
    glow1,
    glow2,
    glow3,
    desc
  ] = notes[noteKey] || [
    '#87CEFA',
    '#ADD8E6',
    '#dbf6ff',
    ''
  ];

  if (notes[noteKey]) {
    nameColor = glow1;
    newSongType = noteKey;
  }

  /*
   * BRB STATE
   */

  if (songNote !== 'brb') {
    brb = false;
  }

  /*
   * IMAGE
   */

  if (
    current.song &&
    current.song.title === '바나나 차차 Banana Cha Cha'
  ) {
    zImage.style.backgroundImage = `url(images/banana.gif)`;

  } else if (newSong) {
    zImage.style.backgroundImage = `url(images/sign.gif)`;

  } else if (songNote === 'brb') {
    zImage.style.backgroundImage = `url(images/brb.gif)`;

  } else if (notes[songNote]) {
    if (Month === 12 || Month === 1) {
      zImage.style.backgroundImage = `url(images/xmas/sign.gif)`;
    } else {
      zImage.style.backgroundImage = `url(images/sign.gif)`;
    }
  } else {
    if (Month === 12 || Month === 1) {
      zImage.style.backgroundImage = `url(images/xmas/cheer.gif)`;
    } else {
      zImage.style.backgroundImage = `url(images/cheer.gif)`;
    }

  }

  /*
   * SHOW USER
   */

  if (
    getComputedStyle(userName).visibility === 'hidden' &&
    !brb
  ) {
    userName.style.visibility = 'visible';
    userNameColor.style.visibility = 'visible';
  }

  if (userNameText.textContent !== requestedBy) {
    userNameText.textContent = requestedBy;
  }

  if (
    getComputedStyle(userNameColor).backgroundColor !==
    toRGB(nameColor)
  ) {
    userNameColor.style.backgroundColor = nameColor;
  }

  currentSongType = newSongType;

  /*
   * SONG TYPE
   */

  if (songType.innerHTML !== desc) {
    songType.innerHTML = desc;
  }

  if (
    current &&
    current.song &&
    current.song.title === '바나나 차차 Banana Cha Cha'
  ) {
    songType.innerHTML = '';
  }

  /*
   * GLOW COLORS
   */

  const colorVars = {
    '--glow1': glow1,
    '--glow2': glow1,
    '--glow3': glow2,
    '--glow4': glow3
  };

  Object.entries(colorVars).forEach(([key, value]) => {
    songType.style.setProperty(key, value);
  });

  const shadow =
    `0 0 6px ${glow1}, ` +
    `0 0 12px ${glow1}, ` +
    `0 0 20px ${glow2}, ` +
    `0 0 30px ${glow3}`;

  [songTitle, songArtist].forEach(el => {
    el.style.color = 'white';
    el.style.textShadow = shadow;
  });

  songType.style.color = 'white';
}

let currentIndex = 0;
function cycleInfoText() {
  const infoBox = document.querySelector('.infoText');
  const messages = liveLearns ? [
    config.llStatus[0], config.llStatus[1]] : [config.llStatus[2], config.llStatus[3]];
  if (document.hidden) {
    infoBox.textContent = messages[currentIndex];
    currentIndex = (currentIndex + 1) % messages.length;
    infoBox.classList.add('visible');
    return;
  }
  infoBox.classList.remove('visible');
  const handler = () => {
    clearTimeout(fallback);
    infoBox.removeEventListener('transitionend', handler);
    infoBox.textContent = messages[currentIndex];
    currentIndex = (currentIndex + 1) % messages.length;
    infoBox.style.textShadow = liveLearns
      ? `0 0 2px #000, 0 0 6px #FFFACD, 0 0 12px #FFD700, 0 0 16px #FFFFE0`
      : `0 0 2px #000, 0 0 6px #FF0000, 0 0 12px #FF4C4C, 0 0 16px #FF7373`;
    requestAnimationFrame(() => {
      infoBox.classList.add('visible');
    });
  };
  const fallback = setTimeout(handler, 1100);
  infoBox.addEventListener('transitionend', handler);
}


