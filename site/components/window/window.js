(() => {
  function setPosition(box, left, top) {
    const maxLeft = Math.max(0, window.innerWidth - box.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - box.offsetHeight);

    box.style.left = `${Math.min(Math.max(left, 0), maxLeft)}px`;
    box.style.top = `${Math.min(Math.max(top, 0), maxTop)}px`;
  }

  document.addEventListener("pointerdown", (event) => {
    if (!(event.target instanceof Element) || event.button !== 0) return;

    const box = event.target.closest(".window");
    if (!box) return;

    event.preventDefault();
    const bounds = box.getBoundingClientRect();
    const offsetX = event.clientX - bounds.left;
    const offsetY = event.clientY - bounds.top;
    const pointerId = event.pointerId;

    box.style.transform = "none";
    setPosition(box, bounds.left, bounds.top);
    box.classList.add("is-dragging");
    box.setPointerCapture(event.pointerId);

    const onPointerMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      setPosition(box, moveEvent.clientX - offsetX, moveEvent.clientY - offsetY);
    };

    const stopDragging = (endEvent) => {
      if (endEvent.pointerId !== pointerId) return;
      box.removeEventListener("pointermove", onPointerMove);
      box.removeEventListener("pointerup", stopDragging);
      box.removeEventListener("pointercancel", stopDragging);
      box.classList.remove("is-dragging");
    };

    box.addEventListener("pointermove", onPointerMove);
    box.addEventListener("pointerup", stopDragging);
    box.addEventListener("pointercancel", stopDragging);
  });
})();
