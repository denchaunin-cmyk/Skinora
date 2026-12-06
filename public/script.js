
const cases = [
  {
    name: "CLASSIC CASE",
    price: 100,
    icon: "📦",
    skins: [
      { name: "AK-47 | Redline", rarity: "RARE", color: "#4b91ff" },
      { name: "AWP | Atheris", rarity: "UNCOMMON", color: "#8bc34a" },
      { name: "M4A1-S | Decimator", rarity: "RARE", color: "#4b91ff" },
      { name: "Glock-18 | Fade", rarity: "EPIC", color: "#b35cff" },
      { name: "USP-S | Kill Confirmed", rarity: "LEGENDARY", color: "#ffb52e" }
    ]
  },
  {
    name: "AWP CASE",
    price: 250,
    icon: "🎯",
    skins: [
      { name: "AWP | Atheris", rarity: "UNCOMMON", color: "#8bc34a" },
      { name: "AWP | Asiimov", rarity: "EPIC", color: "#b35cff" },
      { name: "AWP | Neo-Noir", rarity: "RARE", color: "#4b91ff" },
      { name: "AWP | Hyper Beast", rarity: "LEGENDARY", color: "#ffb52e" },
      { name: "AWP | Dragon Lore", rarity: "LEGENDARY", color: "#ffb52e" }
    ]
  },
  {
    name: "KNIFE CASE",
    price: 500,
    icon: "🔪",
    skins: [
      { name: "Karambit | Fade", rarity: "LEGENDARY", color: "#ffb52e" },
      { name: "Butterfly Knife | Doppler", rarity: "LEGENDARY", color: "#ffb52e" },
      { name: "M9 Bayonet | Marble Fade", rarity: "EPIC", color: "#b35cff" },
      { name: "Bayonet | Slaughter", rarity: "RARE", color: "#4b91ff" }
    ]
  },
  {
    name: "GLOVE CASE",
    price: 350,
    icon: "🧤",
    skins: [
      { name: "Sport Gloves | Vice", rarity: "LEGENDARY", color: "#ffb52e" },
      { name: "Specialist Gloves | Fade", rarity: "EPIC", color: "#b35cff" },
      { name: "Driver Gloves | King Snake", rarity: "RARE", color: "#4b91ff" },
      { name: "Moto Gloves | Eclipse", rarity: "UNCOMMON", color: "#8bc34a" }
    ]
  }
];

let balance = 1000;
let inventory = [];
let opening = false;

const casesContainer = document.getElementById("cases");
const balanceElement = document.getElementById("balance");
const resultElement = document.getElementById("result");
const inventoryElement = document.getElementById("inventory");

// Дополнительное оформление рулетки
const style = document.createElement("style");
style.textContent = `
.roulette-window {
  overflow: hidden;
  position: relative;
  width: 100%;
  margin: 20px 0;
  border: 2px solid #ff303c;
  border-radius: 12px;
  background: #090a0e;
}
.roulette-window:after {
  content: "";
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 3px;
  background: #fff;
  box-shadow: 0 0 12px #ff303c;
  transform: translateX(-50%);
  z-index: 2;
}
.roulette-strip {
  display: flex;
  gap: 10px;
  padding: 15px;
  width: max-content;
  transform: translateX(0);
}
.roulette-item {
  flex: 0 0 145px;
  height: 115px;
  background: #191b25;
  border: 1px solid #444;
  border-bottom: 4px solid var(--rarity);
  border-radius: 9px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 8px;
  font-size: 12px;
}
.roulette-item b {
  color: var(--rarity);
  margin-top: 9px;
  font-size: 10px;
}
.win-result {
  color: #ffd45c;
  font-size: 17px;
  font-weight: bold;
  padding: 15px 0;
}
button:disabled {
  opacity: .5;
}
`;
document.head.appendChild(style);

function renderCases() {
  casesContainer.innerHTML = "";

  cases.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "case";

    card.innerHTML = `
      <div class="case-icon">${item.icon}</div>
      <h3>${item.name}</h3>
      <p>${item.price} монет</p>
      <button>ОТКРЫТЬ</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      openCase(index);
    });

    casesContainer.appendChild(card);
  });
}

function renderInventory() {
  if (inventory.length === 0) {
    inventoryElement.textContent = "Пока пусто";
    return;
  }

  inventoryElement.innerHTML = inventory.map(skin => `
    <p style="color:${skin.color}">
      🎁 ${skin.name} — ${skin.rarity}
    </p>
  `).join("");
}

function openCase(index) {
  if (opening) return;

  const item = cases[index];
  showCaseOpening(item);

  if (balance < item.price) {
    resultElement.textContent = "Недостаточно монет!";
    return;
  }

  opening = true;
  balance -= item.price;
  balanceElement.textContent = balance;

  const buttons = casesContainer.querySelectorAll("button");
  buttons.forEach(button => button.disabled = true);

  // Выбираем выигрыш заранее
  const winner = item.skins[
    Math.floor(Math.random() * item.skins.length)
  ];

  // Создаём ленту из 35 предметов
  const stripItems = [];

  for (let i = 0; i < 35; i++) {
    stripItems.push(
      i === 30
        ? winner
        : item.skins[Math.floor(Math.random() * item.skins.length)]
    );
  }

  const strip = openingRoulette;
  strip.style.transition = "none";
strip.style.transform = "translateX(0)";
strip.innerHTML = "";
  strip.innerHTML = "";
  strip.className = "roulette-strip";
  openingTitle.textContent = item.name + " — РУЛЕТКА";

  stripItems.forEach((skin, index) => {
  const card = document.createElement("div");
  card.className = "roulette-item";
  card.style.setProperty("--rarity", skin.color);

  if (index === 30) {
    card.classList.add("winner");
    card.dataset.rarity = skin.rarity;
  }

  const skinImage = getSkinImage(skin.name);

card.innerHTML = `
  ${skinImage
    ? `<img src="${skinImage}" alt="${skin.name}">`
    : `<span>🔫</span>`
  }
  <span>${skin.name}</span>
  <b>${skin.rarity}</b>
`;

  strip.appendChild(card);
});

  // Центрируем выигрышный предмет
  requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const winningCard = strip.children[30];
    const windowWidth = strip.parentElement.clientWidth;

    const offset =
      windowWidth / 2 -
      winningCard.offsetLeft -
      winningCard.offsetWidth / 2;

    strip.style.transition = "transform 5s cubic-bezier(.08,.75,.12,1)";
    strip.style.transform = `translateX(${offset}px)`;
  });
});

  setTimeout(() => {
    inventory.unshift(winner);
    document.getElementById("openedCases").textContent =
  Number(document.getElementById("openedCases").textContent) + 1;

document.getElementById("skinsCount").textContent = inventory.length;
  if (winner.rarity === "LEGENDARY") {
    showBigWin(winner);
  }

  const winImage = getSkinImage(winner.name);

  openingTitle.textContent = "ПОЗДРАВЛЯЕМ!";

  document.getElementById("winResult").innerHTML = `
    <div class="win-card">
      ${winImage
        ? `<img src="${winImage}" alt="${winner.name}">`
        : ""
      }

      <h2>${winner.name}</h2>

      <div class="rarity" style="color:${winner.color}">
        ${winner.rarity}
      </div>

      <div class="win-actions">
        <button id="sellWin">ПРОДАТЬ</button>
        <button id="keepWin">ЗАБРАТЬ</button>
      </div>
    </div>
  `;

  const sellWin = document.getElementById("sellWin");
  const keepWin = document.getElementById("keepWin");

  sellWin.addEventListener("click", () => {
    const prices = {
      UNCOMMON: 20,
      RARE: 50,
      EPIC: 150,
      LEGENDARY: 500
    };

    const price = prices[winner.rarity] || 20;
    const position = inventory.indexOf(winner);

    if (position !== -1) {
      inventory.splice(position, 1);
    }

    balance += price;
    balanceElement.textContent = balance;

    renderInventory();
    caseOpening.classList.add("hidden");
  });

  keepWin.addEventListener("click", () => {
    renderInventory();
    caseOpening.classList.add("hidden");
  });

  renderInventory();

  opening = false;
  buttons.forEach(button => button.disabled = false);
}, 5300);
}

renderCases();
renderInventory();



async function loadSkinImages() {
  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json"
    );

    if (!response.ok) throw new Error("Catalog unavailable");

    const data = await response.json();

    data.forEach(item => {
      if (item.name && item.image) {
        skinImages[item.name] = item.image;
      }
    });

    console.log("Loaded skins:", Object.keys(skinImages).length);

    renderCases();
    renderInventory();
  } catch (error) {
    console.log("Image loading error:", error);
  }
}

function getSkinImage(name) {
  if (skinImages[name]) return skinImages[name];

  const normalize = value => value
    .toLowerCase()
    .replace(/★|stattrak™|souvenir/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const target = normalize(name);

  const match = Object.entries(skinImages).find(([key]) => {
    return normalize(key) === target;
  });

  return match ? match[1] : null;
}


// Оформление изображений
const imageStyle = document.createElement("style");

imageStyle.textContent = `
.skin-preview {
  width: 100%;
  height: 105px;
  object-fit: contain;
  margin: 10px 0;
  filter: drop-shadow(0 5px 10px #000);
}

.inventory-item {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #20212a;
  padding: 10px;
  margin: 10px 0;
  border-radius: 10px;
  text-align: left;
}

.inventory-item img {
  width: 90px;
  height: 65px;
  object-fit: contain;
}

.inventory-item p {
  font-size: 12px;
}
`;

document.head.appendChild(imageStyle);

// Обновляем карточки кейсов
renderCases = function() {
  casesContainer.innerHTML = "";

  cases.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "case";

    const preview = item.skins[0];
    const image = getSkinImage(preview.name);

    card.innerHTML = `
      <div class="case-icon">
  ${image
    ? `<img class="skin-preview" src="${image}" alt="${preview.name}">`
    : item.icon
  }
</div>
      
      <h3>${item.name}</h3>
      <p>${item.price} монет</p>
      <button>ОТКРЫТЬ</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      openCase(index);
    });

    casesContainer.appendChild(card);
  });
};

// Инвентарь с продажей скинов
renderInventory = function() {
  document.getElementById("skinsCount").textContent = inventory.length;
  if (inventory.length === 0) {
    inventoryElement.textContent = "Пока пусто";
    return;
  }

  inventoryElement.innerHTML = inventory.map((skin, index) => {
    const image = getSkinImage(skin.name);

    return `
      <div class="inventory-item">
        ${image
          ? `<img src="${image}" alt="${skin.name}">`
          : `<span>🔫</span>`
        }

        <div class="inventory-info">
          <p style="color:${skin.color}">
            ${skin.name}
          </p>
          <small>${skin.rarity}</small>
          <button class="sell-button" data-index="${index}">
            ПРОДАТЬ
          </button>
        </div>
      </div>
    `;
  }).join("");

  inventoryElement.querySelectorAll(".sell-button").forEach(button => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      const skin = inventory[index];

      if (!skin) return;

      const prices = {
        UNCOMMON: 20,
        RARE: 50,
        EPIC: 150,
        LEGENDARY: 500
      };

      const price = prices[skin.rarity] || 10;

      balance += price;
      balanceElement.textContent = balance;

      inventory.splice(index, 1);

      resultElement.textContent =
        `💰 ${skin.name} продан за ${price} монет!`;

      renderInventory();
    });
  });
};

  

loadSkinImages();
const skinImages = {};

async function loadSkinImages() {
  try {
    const response = await fetch(
      "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json"
    );

    const skins = await response.json();

    skins.forEach(skin => {
      if (skin.name && skin.image) {
        skinImages[skin.name.toLowerCase()] = skin.image;
      }
    });

    renderCases();
    renderInventory();

    console.log("Изображения загружены:", Object.keys(skinImages).length);
  } catch (error) {
    console.error("Ошибка загрузки изображений:", error);
  }
}

function getSkinImage(name) {
  const normalize = value => value
    .toLowerCase()
    .replace(/★/g, "")
    .replace(/stattrak™/gi, "")
    .replace(/souvenir/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const target = normalize(name);

  const match = Object.entries(skinImages).find(([key]) => {
    return normalize(key) === target;
  });

  return match ? match[1] : "";
}

loadSkinImages();function showBigWin(skin) {
  const image = getSkinImage(skin.name);

  const overlay = document.createElement("div");
  overlay.className = "big-win";

  overlay.innerHTML = `
    <div class="particles"></div>
    <h2>🏆 LEGENDARY WIN!</h2>
    ${image
      ? `<img src="${image}" alt="${skin.name}">`
      : `<div style="font-size:90px">🔫</div>`
    }
    <p>${skin.name}</p>
    <p style="color:#ffb52e">${skin.rarity}</p>
    <button>ЗАБРАТЬ ВЫИГРЫШ</button>
  `;

  overlay.querySelector("button").addEventListener("click", () => {
    overlay.remove();
  });

  document.body.appendChild(overlay);
}// Экран открытия кейса
const caseOpening = document.getElementById("caseOpening");
const openingTitle = document.getElementById("openingTitle");
const openingImage = document.getElementById("openingImage");
const closeOpening = document.getElementById("closeOpening");

closeOpening.addEventListener("click", () => {
  caseOpening.classList.add("hidden");
});

function showCaseOpening(item) {
  document.getElementById("winResult").innerHTML = "";
  openingRoulette.innerHTML = "";

  const preview = item.skins[0];
  const image = getSkinImage(preview.name);

  openingTitle.textContent = item.name;
  openingImage.src = image || "";

  caseOpening.classList.remove("hidden");
}

const changeNameButton = document.getElementById("changeName");
const playerName = document.getElementById("playerName");

changeNameButton.addEventListener("click", () => {
  const newName = prompt("Введи свой новый никнейм:");

  if (newName && newName.trim() !== "") {
    playerName.textContent = newName.trim();
  }
});

const steamLoginButton = document.getElementById("steamLogin");

if (steamLoginButton) {
  steamLoginButton.addEventListener("click", () => {
    window.location.href = "/.netlify/functions/steam-login";
  });
}

async function checkSteamSession() {
  try {
    const response = await fetch("/.netlify/functions/steam-session");
    const data = await response.json();

    if (data.authenticated) {
      const button = document.getElementById("steamLogin");

      if (button) {
        button.textContent = data.user.username;
        button.disabled = true;
      }

      const balance = document.getElementById("balance");

      if (balance) {
        balance.textContent = data.user.demo_balance;
      }

      const playerName = document.getElementById("playerName");

      if (playerName) {
        playerName.textContent = data.user.username;
      }
    }
  } catch (error) {
    console.error("Steam session check failed:", error);
  }
}

checkSteamSession();
