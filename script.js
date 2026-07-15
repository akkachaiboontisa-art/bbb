const timeButton = document.getElementById('timeButton');
const timeDisplay = document.getElementById('timeDisplay');
const yearSpan = document.getElementById('year');

if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

if (timeButton && timeDisplay) {
  timeButton.addEventListener('click', () => {
    const now = new Date();
    timeDisplay.textContent = `Current local time: ${now.toLocaleTimeString()}`;
  });
}
