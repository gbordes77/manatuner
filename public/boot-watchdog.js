/** Install before the app executes. Only a live React route can signal readiness. */
;(function () {
  var recovery = document.getElementById('mt-boot-recovery')
  var status = document.getElementById('mt-boot-status')
  var retry = document.getElementById('mt-boot-recover')
  if (!recovery || !status || !retry) return

  // The language button remembers a choice (src/i18n/preference.ts). Without one, the address decides.
  var choice = null
  try {
    choice = localStorage.getItem('manatuner-language')
  } catch {
    /* blocked storage */
  }
  var french = choice === 'fr' || (choice !== 'en' && /^\/fr(\/|$)/.test(window.location.pathname))
  if (french) {
    recovery.setAttribute('aria-label', 'Reprise du démarrage de ManaTuner')
    recovery.lang = 'fr'
    retry.textContent = 'Recharger ManaTuner'
  }
  // The snapshot of the page is in the other language: wait for the app instead of flashing it.
  var snapshot = document.getElementById('root')
  if (snapshot && french !== (document.documentElement.lang === 'fr'))
    snapshot.style.visibility = 'hidden'
  // The snapshot always holds the feedback banner. Drop it at once for people who closed it.
  try {
    var banner = document.querySelector('[data-feedback-banner]')
    if (banner && localStorage.getItem('manatuner-feedback-banner-dismissed-v1') === '1')
      banner.style.display = 'none'
  } catch {
    /* blocked storage */
  }
  function showPage() {
    if (snapshot) snapshot.style.visibility = ''
  }

  var ready = false
  var failed = false
  var retrying = false
  var deadline = setTimeout(function () {
    mark('slow')
    showRecovery()
  }, 10000)

  function mark(state) {
    // Fixed local diagnostic categories. No URL, deck, storage or network.
    if (typeof performance.mark === 'function') performance.mark('manatuner:boot:' + state)
  }

  function updateStatus() {
    if (!navigator.onLine) {
      status.textContent = french
        ? 'Vous êtes hors ligne. Reconnectez-vous, puis rechargez ManaTuner.'
        : 'You are offline. Reconnect, then reload ManaTuner.'
    } else if (retrying) {
      status.textContent = french ? 'Rechargement de ManaTuner…' : 'Reloading ManaTuner…'
    } else if (failed) {
      status.textContent = french
        ? 'ManaTuner n’a pas pu se charger. Rechargez pour réessayer.'
        : 'ManaTuner could not load. Reload to try again.'
    } else {
      status.textContent = french
        ? 'ManaTuner met plus de temps que prévu. Vous pouvez attendre ou recharger.'
        : 'ManaTuner is taking longer than expected. You can wait or reload.'
    }
  }

  function showRecovery() {
    if (ready) return
    showPage()
    recovery.hidden = false
    updateStatus()
  }

  function showFailure() {
    if (ready || failed) return
    mark('failed')
    failed = true
    clearTimeout(deadline)
    showRecovery()
  }

  window.addEventListener('manatuner:boot-ready', function () {
    if (failed || ready) return
    mark('ready')
    ready = true
    showPage()
    clearTimeout(deadline)
    recovery.hidden = true
  })
  window.addEventListener(
    'error',
    function (event) {
      if (event.target instanceof HTMLScriptElement && event.target.type === 'module') {
        showFailure()
      }
    },
    true
  )
  window.addEventListener('vite:preloadError', showFailure)
  window.addEventListener('online', updateStatus)
  window.addEventListener('offline', updateStatus)
  mark('watching')

  async function clearClientCaches() {
    await Promise.allSettled([
      (async function () {
        if (!('serviceWorker' in navigator)) return
        var registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(
          registrations.map(function (registration) {
            return registration.unregister()
          })
        )
      })(),
      (async function () {
        if (!('caches' in window)) return
        var keys = await window.caches.keys()
        await Promise.all(
          keys.map(function (key) {
            return window.caches.delete(key)
          })
        )
      })(),
    ])
  }

  retry.addEventListener('click', async function () {
    if (retrying || ready || !navigator.onLine) {
      updateStatus()
      return
    }
    mark('retry')
    retrying = true
    retry.disabled = true
    updateStatus()

    // A stalled cleanup must not prevent a manual retry. Drafts and history use localStorage.
    var cleanupDeadline
    await Promise.race([
      clearClientCaches(),
      new Promise(function (resolve) {
        cleanupDeadline = setTimeout(resolve, 1500)
      }),
    ])
    clearTimeout(cleanupDeadline)
    if (ready || !navigator.onLine) {
      retrying = false
      retry.disabled = false
      updateStatus()
      return
    }
    var url = new URL(window.location.href)
    url.searchParams.set('_boot', String(Date.now()))
    window.location.replace(url.toString())
  })
})()
