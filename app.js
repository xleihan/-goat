// ==========================================================================
// Frutiger Aero One Piece Store - Application JavaScript
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  let allProducts = [];
  
  // DOM Elements
  const productsGrid = document.getElementById('products-grid');
  const resultsCount = document.querySelector('.results-count');
  const searchInput = document.getElementById('search-input');
  const statusFilters = document.querySelectorAll('.status-filter');
  const priceSort = document.getElementById('price-sort');
  
  // Modal Elements
  const modal = document.getElementById('product-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalImg = document.getElementById('modal-product-img');
  const modalStatus = document.getElementById('modal-product-status');
  const modalTitle = document.getElementById('modal-product-title');
  const modalPrice = document.getElementById('modal-product-price');
  const modalBuyBtn = document.getElementById('modal-buy-btn');

  // 1. 動態氣泡背景生成
  initBubbles();

  // 2. 獲取商品資料
  if (window.productsData && Array.isArray(window.productsData)) {
    allProducts = window.productsData;
    renderProducts(allProducts);
    initFilters();
  } else {
    console.error('Error: window.productsData is not defined');
    productsGrid.innerHTML = `
      <div class="glass-card" style="grid-column: 1/-1; padding: 40px; text-align: center; color: var(--glow-cyan);">
        <p style="font-size: 18px; font-weight: 600;">⚠️ 載入商品資料時出錯</p>
        <p style="font-size: 14px; opacity: 0.8; margin-top: 10px;">請確保已生成 data/products.js 並正確載入。</p>
      </div>
    `;
  }

  // ==========================================================================
  // 商品渲染與 3D 傾斜 / 閃卡光斑邏輯
  // ==========================================================================
  
  function renderProducts(products) {
    productsGrid.innerHTML = '';
    
    if (products.length === 0) {
      resultsCount.textContent = '找不到符合條件的寶藏卡牌 🏴‍☠️';
      productsGrid.innerHTML = `
        <div class="glass-card" style="grid-column: 1/-1; padding: 60px; text-align: center;">
          <p style="font-size: 18px; color: var(--soft-cyan); font-weight: 600;">未找到卡片</p>
          <p style="font-size: 14px; opacity: 0.7; margin-top: 8px;">試著調整您的搜尋關鍵字或篩選條件！</p>
        </div>
      `;
      return;
    }
    
    resultsCount.textContent = `在大祕寶中找到了 ${products.length} 張卡牌`;

    products.forEach(product => {
      const cardWrapper = document.createElement('div');
      cardWrapper.className = 'product-card-wrapper';
      
      const tagClass = product.status === '全新' ? 'tag-new' : 'tag-used';
      // 圖片若沒有抓到，則使用備用預設圖
      const imgPath = product.imageUrl ? `public/images/products/${product.localImageName}` : 'public/images/illustrations/treasure_chest.png';

      cardWrapper.innerHTML = `
        <div class="product-card glass-card" data-id="${product.id}">
          <div class="card-tag ${tagClass}">${product.status}</div>
          <div class="card-img-box">
            <img src="${imgPath}" alt="${product.title}" loading="lazy">
            <div class="card-foil"></div>
          </div>
          <div class="card-info">
            <h3 class="card-title">${product.title}</h3>
            <div class="card-footer">
              <span class="card-price">${product.price}</span>
              <div class="card-action-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>
              </div>
            </div>
          </div>
        </div>
      `;

      const card = cardWrapper.querySelector('.product-card');
      
      // 綁定 3D Tilt 與閃卡光斑事件
      bindCard3DEffects(card);

      // 點擊開啟 Modal 詳情
      card.addEventListener('click', () => {
        openModal(product);
      });

      productsGrid.appendChild(cardWrapper);
    });
  }

  // 3D 卡牌傾斜與炫彩光斑 (Foil Shine)
  function bindCard3DEffects(card) {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left; // 游標在卡片內的 X
      const y = e.clientY - rect.top;  // 游標在卡片內的 Y
      
      const w = rect.width;
      const h = rect.height;
      
      // 計算傾斜角度 (-10deg 到 10deg)
      const rotateY = ((x / w) - 0.5) * 20; 
      const rotateX = (((y / h) - 0.5) * -20);
      
      // 計算閃卡光斑中心點百分比
      const shineX = (x / w) * 100;
      const shineY = (y / h) * 100;
      
      // 套用 CSS 變數
      card.style.setProperty('--rotate-x', `${rotateX}deg`);
      card.style.setProperty('--rotate-y', `${rotateY}deg`);
      card.style.setProperty('--shine-x', `${shineX}%`);
      card.style.setProperty('--shine-y', `${shineY}%`);
      card.style.setProperty('--shine-opacity', '0.7');
    });

    card.addEventListener('mouseleave', () => {
      // 重置回原始狀態，並加上平滑的過渡
      card.style.transition = 'transform 0.5s ease, box-shadow 0.5s ease';
      card.style.setProperty('--rotate-x', '0deg');
      card.style.setProperty('--rotate-y', '0deg');
      card.style.setProperty('--shine-opacity', '0');
      
      // 動畫結束後移除 transition 屬性，避免滑鼠移入時的反應遲鈍
      setTimeout(() => {
        card.style.transition = 'transform 0.1s ease-out, box-shadow 0.2s ease-out';
      }, 500);
    });
    
    card.addEventListener('mouseenter', () => {
      // 確保滑鼠移入時沒有延遲
      card.style.transition = 'transform 0.1s ease-out, box-shadow 0.2s ease-out';
    });
  }

  // ==========================================================================
  // 篩選與搜尋邏輯
  // ==========================================================================
  
  function initFilters() {
    // 搜尋輸入監聽
    searchInput.addEventListener('input', filterAndSort);
    
    // 狀態篩選監聽
    statusFilters.forEach(cb => {
      cb.addEventListener('change', filterAndSort);
    });
    
    // 價格排序監聽
    priceSort.addEventListener('change', filterAndSort);
  }

  function filterAndSort() {
    const query = searchInput.value.toLowerCase().trim();
    
    // 取得選取的狀態值
    const activeStatuses = Array.from(statusFilters)
      .filter(cb => cb.checked)
      .map(cb => cb.value);
      
    let filtered = allProducts.filter(product => {
      // 關鍵字搜尋符合
      const matchesSearch = product.title.toLowerCase().includes(query);
      // 狀態符合
      const matchesStatus = activeStatuses.includes(product.status);
      
      return matchesSearch && matchesStatus;
    });

    // 價格排序
    const sortVal = priceSort.value;
    if (sortVal === 'asc' || sortVal === 'desc') {
      filtered.sort((a, b) => {
        // 將 NT$ 2,950 字串轉為整數
        const priceA = parseInt(a.price.replace(/[^\d]/g, ''), 10) || 0;
        const priceB = parseInt(b.price.replace(/[^\d]/g, ''), 10) || 0;
        
        return sortVal === 'asc' ? priceA - priceB : priceB - priceA;
      });
    }

    renderProducts(filtered);
  }

  // ==========================================================================
  // Modal 彈窗控制
  // ==========================================================================
  
  function openModal(product) {
    const imgPath = product.imageUrl ? `public/images/products/${product.localImageName}` : 'public/images/illustrations/treasure_chest.png';
    modalImg.src = imgPath;
    modalImg.alt = product.title;
    
    modalStatus.textContent = product.status;
    modalStatus.className = `modal-status-badge ${product.status === '全新' ? 'new' : 'used'}`;
    
    modalTitle.textContent = product.title;
    modalPrice.textContent = product.price;
    modalBuyBtn.href = product.url;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // 防止底層捲動
  }

  function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  modalCloseBtn.addEventListener('click', closeModal);
  
  // 點擊彈窗外部背景亦關閉
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  // 按 Esc 鍵關閉彈窗
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });

  // ==========================================================================
  // 背景氣泡動畫產生器 (Frutiger Aero aesthetic)
  // ==========================================================================
  
  function initBubbles() {
    const container = document.getElementById('bubble-container');
    const bubbleCount = 45; // 氣泡總量
    
    for (let i = 0; i < bubbleCount; i++) {
      createBubble(container, true);
    }
  }

  function createBubble(container, isInit = false) {
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    
    // 隨機大小：15px 到 45px
    const size = Math.random() * 30 + 15;
    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    
    // 隨機水平位置
    bubble.style.left = `${Math.random() * 100}%`;
    
    // 隨機透明度
    const opacity = Math.random() * 0.4 + 0.1;
    bubble.style.setProperty('--opacity', opacity);
    
    // 隨機上升速度：8秒 到 20秒
    const speed = Math.random() * 12 + 8;
    bubble.style.setProperty('--speed', `${speed}s`);
    
    // 初始化時隨機分佈垂直高度，之後的氣泡從最底下升起
    if (isInit) {
      const initialDelay = Math.random() * -20; // 負的延遲代表動畫已經播放了一部分
      bubble.style.animationDelay = `${initialDelay}s`;
    } else {
      bubble.style.animationDelay = '0s';
    }

    container.appendChild(bubble);

    // 當一個氣泡動畫播放完畢，移除並重新生成，避免 DOM 膨脹
    bubble.addEventListener('animationiteration', () => {
      bubble.style.left = `${Math.random() * 100}%`;
      const newSize = Math.random() * 30 + 15;
      bubble.style.width = `${newSize}px`;
      bubble.style.height = `${newSize}px`;
      bubble.style.setProperty('--speed', `${Math.random() * 12 + 8}s`);
    });
  }
});
