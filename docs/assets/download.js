const repository = 'MasterDaruma/deyi-multi-hei';
const releaseAPI = 'https://api.github.com/repos/' + repository + '/releases/latest';
const assetBase = 'https://github.com/' + repository + '/releases/download/';
const download = document.getElementById('download-font');
const version = document.getElementById('download-version');

async function loadLatestRelease() {
  try {
    const response = await fetch(releaseAPI, {signal: AbortSignal.timeout(4500)});
    if (!response.ok) return;
    const release = await response.json();
    const asset = release.assets.find(item => item.name === 'DeyiMultiHei-' + release.tag_name + '.zip')
      ?? release.assets.find(item => item.name === 'DeyiMultiHei.zip');
    if (!asset?.browser_download_url?.startsWith(assetBase)) return;
    download.href = asset.browser_download_url;
    version.textContent = release.tag_name + ' · ZIP';
  } catch {
    // Keep the direct link to the bundled release if the API is unavailable.
  }
}

let pending = true;
const latestRelease = loadLatestRelease().finally(() => { pending = false; });
download.addEventListener('click', async event => {
  if (!pending || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  await latestRelease;
  location.assign(download.href);
});
