// Topic filters on the Insights page
{
  const tiles = document.getElementById('tiles'), buttons = [...document.querySelectorAll('.topics button')];
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    tiles.classList.toggle('even', b.dataset.t !== '');
    tiles.querySelectorAll('.tile').forEach(t => { t.hidden = b.dataset.t !== '' && t.dataset.topic !== b.dataset.t; });
  }));
}
