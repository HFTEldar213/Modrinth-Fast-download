let currentButtons = [];

function removeAllButtons() {
  document.querySelectorAll('.fast-dl-btn').forEach(btn => btn.remove());
  currentButtons = [];
}

function addButtons() {
  const params = new URLSearchParams(window.location.search);
  
  const versions = params.getAll('v');
  
  const loaders = [];
  params.getAll('g').forEach(g => {
    const loaderName = g.replace('categories:', '').toLowerCase();
    if (['fabric', 'forge', 'neoforge', 'quilt', 'modloader', 'rift', 'liteloader'].includes(loaderName)) {
      loaders.push(loaderName);
    }
  });
  
  if (versions.length !== 1 || loaders.length !== 1) {
    removeAllButtons();
    return;
  }
  
  const version = versions[0];
  const loader = loaders[0];
  
  const links = document.querySelectorAll('a[href^="/mod/"]');
  
  links.forEach(link => {
    const href = link.getAttribute('href');
    const match = href.match(/\/mod\/([^\/\?]+)/);
    if (!match) return;
    
    const modId = match[1];
    
    let parent = link.parentElement;
    while (parent && parent.offsetHeight < 60) {
      parent = parent.parentElement;
    }
    
    if (!parent) return;
    if (parent.querySelector('.fast-dl-btn')) return;
    
    const pos = window.getComputedStyle(parent).position;
    if (pos === 'static') {
      parent.style.position = 'relative';
    }
    
    const btn = document.createElement('button');
    btn.className = 'fast-dl-btn';
    btn.textContent = '⬇️ Быстрая загрузка';
    btn.style.cssText = `
      position: absolute !important;
      right: 16px !important;
      bottom: 16px !important;
      padding: 10px 18px !important;
      background: linear-gradient(135deg, #17a856 0%, #15944a 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 8px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      z-index: 99999 !important;
      font-size: 13px !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2) !important;
      transition: all 0.2s !important;
    `;
    
    btn.onmouseenter = () => {
      if (!btn.disabled) {
        btn.style.background = 'linear-gradient(135deg, #19b961 0%, #17a356 100%) !important';
        btn.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.25) !important';
      }
    };
    
    btn.onmouseleave = () => {
      if (!btn.disabled) {
        btn.style.background = 'linear-gradient(135deg, #17a856 0%, #15944a 100%) !important';
        btn.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.2) !important';
      }
    };
    
    btn.onclick = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      btn.disabled = true;
      btn.textContent = '⏳ Проверка...';
      btn.style.background = 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%) !important';
      
      try {
        const apiUrl = `https://api.modrinth.com/v2/project/${modId}/version?loaders=["${loader}"]&game_versions=["${version}"]`;
        
        const res = await fetch(apiUrl);
        if (!res.ok) throw new Error(`API ошибка: ${res.status}`);
        
        const data = await res.json();
        
        if (data.length === 0) {
          btn.textContent = '⚠️ Не поддерживается';
          btn.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important';
          btn.style.cursor = 'not-allowed';
          setTimeout(() => {
            btn.disabled = false;
            btn.textContent = '⬇️ Быстрая загрузка';
            btn.style.background = 'linear-gradient(135deg, #17a856 0%, #15944a 100%) !important';
            btn.style.cursor = 'pointer';
          }, 3000);
          return;
        }
        
        btn.textContent = '⏳ Загрузка...';
        
        const file = data[0].files.find(f => f.primary) || data[0].files[0];
        if (!file) throw new Error('Файл не найден');
        
        chrome.runtime.sendMessage({
          action: 'download',
          url: file.url,
          filename: file.filename
        }, (response) => {
          if (chrome.runtime.lastError) {
            throw new Error(chrome.runtime.lastError.message);
          }
          
          if (response && response.success) {
            btn.textContent = '✅ Загружено!';
            btn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%) !important';
            setTimeout(() => {
              btn.disabled = false;
              btn.textContent = '⬇️ Быстрая загрузка';
              btn.style.background = 'linear-gradient(135deg, #17a856 0%, #15944a 100%) !important';
            }, 3000);
          } else {
            throw new Error('Ошибка загрузки');
          }
        });
      } catch (err) {
        console.error('Ошибка:', err);
        btn.textContent = '❌ Ошибка';
        btn.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important';
        setTimeout(() => {
          btn.disabled = false;
          btn.textContent = '⬇️ Быстрая загрузка';
          btn.style.background = 'linear-gradient(135deg, #17a856 0%, #15944a 100%) !important';
        }, 3000);
      }
    };
    
    parent.appendChild(btn);
    currentButtons.push(btn);
  });
}

setTimeout(addButtons, 500);
setTimeout(addButtons, 1000);
setTimeout(addButtons, 2000);

let lastUrl = location.href;
setInterval(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    removeAllButtons();
    setTimeout(addButtons, 300);
  }
}, 300);

let timeout;
new MutationObserver(() => {
  clearTimeout(timeout);
  timeout = setTimeout(addButtons, 500);
}).observe(document.body, { childList: true, subtree: true });
