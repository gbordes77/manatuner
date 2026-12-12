/** Install before the app executes. Only a live React route can signal readiness. */
(function () {
  var recovery = document.getElementById('mt-boot-recovery')
  var status = document.getElementById('mt-boot-status')
  var retry = document.getElementById('mt-boot-recover')
  if (!recovery || !status || !retry) return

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
      status.textContent = 'You are offline. Reconnect, then reload ManaTuner.'
    } else if (retrying) {
      status.textContent = 'Reloading ManaTuner…'
    } else {
      status.textContent = failed
        ? 'ManaTuner could not load. Reload to try again.'
        : 'ManaTuner is taking longer than expected. You can wait or reload.'
    }
  }

  function showRecovery() {
    if (ready) return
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
    clearTimeout(deadline)
    recovery.hidden = true
  })
  window.addEventListener('error', function (event) {
    if (event.target instanceof HTMLScriptElement && event.target.type === 'module') {
      showFailure()
    }
  }, true)
  window.addEventListener('vite:preloadError', showFailure)
  window.addEventListener('online', updateStatus)
  window.addEventListener('offline', updateStatus)
  mark('watching')

  async function clearClientCaches() {
    await Promise.allSettled([
      (async function () {
        if (!('serviceWorker' in navigator)) return
        var registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map(function (registration) { return registration.unregister() }))
      })(),
      (async function () {
        if (!('caches' in window)) return
        var keys = await window.caches.keys()
        await Promise.all(keys.map(function (key) { return window.caches.delete(key) }))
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
      new Promise(function (resolve) { cleanupDeadline = setTimeout(resolve, 1500) }),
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
