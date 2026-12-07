chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url || tab.url.startsWith("chrome://")) {
    return;
  }

  const target = { tabId: tab.id };

  try {
    // 1. デバッガを接続
    await chrome.debugger.attach(target, "1.3");

    // 2. 印刷用CSS(@media print)ではなく画面表示用CSS(@media screen)を強制
    await chrome.debugger.sendCommand(target, "Emulation.setEmulatedMedia", {
      media: "screen"
    });

    // 3. 背景グラフィックを含めてPDF生成
    const result = await chrome.debugger.sendCommand(target, "Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      marginTop: 0.2,
      marginBottom: 0.2,
      marginLeft: 0.2,
      marginRight: 0.2
    });

    // 4. ファイル名をページタイトルから生成してダウンロード
    const safeTitle = (tab.title || "page")
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 80);

    const dataUrl = "data:application/pdf;base64," + result.data;
    await chrome.downloads.download({
      url: dataUrl,
      filename: `${safeTitle}.pdf`,
      saveAs: false
    });
  } catch (err) {
    console.error("PDF生成エラー:", err);
  } finally {
    // 5. メディア設定を戻してデバッガを解除
    try {
      await chrome.debugger.sendCommand(target, "Emulation.setEmulatedMedia", {
        media: ""
      });
      await chrome.debugger.detach(target);
    } catch (_) {
      // すでに解除済みの場合は無視
    }
  }
});
