// Form Actions - Scroll to enable checkbox, checkbox enables continue
(function () {
  const terms = document.getElementById('terms');
  const agree = document.getElementById('accept');
  const btn = document.getElementById('continue');
  if (!terms || !agree || !btn) return;

  function checkScroll() {
    // the 5px margin allows for rounding when zoomed
    if (terms.scrollTop + terms.clientHeight >= terms.scrollHeight - 5) {
      agree.disabled = false;
    }
  }

  const update = () => btn.disabled = !agree.checked;

  terms.addEventListener('scroll', checkScroll);
  agree.addEventListener('change', update);
  window.addEventListener('pageshow', () => { checkScroll(); update(); });
})();
