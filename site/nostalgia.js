const designStudy = document.querySelector('.design-study-layout');

if (document.documentElement.classList.contains('has-scroll-reveal') && designStudy) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    designStudy.classList.add('is-visible');
    observer.disconnect();
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

  observer.observe(designStudy);
}
