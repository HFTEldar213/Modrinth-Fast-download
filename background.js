// Обработка сообщений от content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'download') {
    // Загружаем файл
    chrome.downloads.download({
      url: request.url,
      filename: request.filename,
      saveAs: false
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        console.error('Ошибка загрузки:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('Загрузка начата:', downloadId);
        sendResponse({ success: true, downloadId: downloadId });
      }
    });
    
    // Возвращаем true для асинхронного ответа
    return true;
  }
});

// Слушаем завершение загрузок
chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current === 'complete') {
    console.log('Загрузка завершена:', delta.id);
  }
  
  if (delta.error) {
    console.error('Ошибка загрузки:', delta.error);
  }
});
