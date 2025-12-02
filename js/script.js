document.addEventListener('DOMContentLoaded', () => {

    // --- Mobile Navigation Toggle ---
    const navToggle = document.querySelector('.nav-toggle');
    const mainNav = document.querySelector('header nav ul');

    if (navToggle && mainNav) {
        navToggle.addEventListener('click', () => {
            mainNav.classList.toggle('nav-active');
            navToggle.classList.toggle('active'); // For X animation
        });

        // Close nav when a link is clicked (for single-page anchors or same-page nav)
        mainNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (mainNav.classList.contains('nav-active')) {
                    if (!link.parentElement.classList.contains('has-submenu')) { // Don't close if it's a submenu parent
                        mainNav.classList.remove('nav-active');
                        navToggle.classList.remove('active');
                    }
                }
            });
        });
    }

    // --- Smooth Scrolling for Anchor Links ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const hrefAttribute = this.getAttribute('href');
            if (hrefAttribute.length > 1 && document.querySelector(hrefAttribute)) {
                e.preventDefault();
                document.querySelector(hrefAttribute).scrollIntoView({
                    behavior: 'smooth'
                });
                 // If mobile nav is open, close it
                if (mainNav && mainNav.classList.contains('nav-active')) {
                    mainNav.classList.remove('nav-active');
                    if(navToggle) navToggle.classList.remove('active');
                }
            }
        });
    });

    // --- Initialize AOS (Animate On Scroll) ---
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 800,
            easing: 'ease-in-out',
            once: true,
            mirror: false,
            anchorPlacement: 'top-bottom',
        });
    }

    // --- Typed.js for Hero Headline ---
    const typedElementContainer = document.querySelector('.hero-headline-dynamic');
    if (typeof Typed !== 'undefined' && typedElementContainer) {
        const typedTextElement = typedElementContainer.querySelector('.typed-text');
        if (typedTextElement) {
            const strings = typedElementContainer.getAttribute('data-typed-strings')
                ? typedElementContainer.getAttribute('data-typed-strings').split(',').map(s => s.trim())
                : ["Innovation", "Creativity", "Future Skills"];

            new Typed(typedTextElement, { // Target the inner span directly
                strings: strings,
                typeSpeed: 70,
                backSpeed: 40,
                backDelay: 1500,
                startDelay: 500,
                loop: true,
                smartBackspace: true,
            });
        }
    }

    // --- Active Nav Link Highlighting ---
    const currentLocation = window.location.pathname.replace(/\/$/, ""); // Normalize current location
    const navLinks = document.querySelectorAll('header nav ul a');

    navLinks.forEach(link => {
        let linkPath = new URL(link.href).pathname.replace(/\/$/, ""); // Normalize link path

        // Special case for index.html or root
        if (linkPath === "" || linkPath.endsWith("index.html")) {
            linkPath = "/index.html"; // Standardize to compare
        }
        let currentCompPath = currentLocation;
        if (currentCompPath === "" || currentCompPath.endsWith("index.html")) {
            currentCompPath = "/index.html";
        }
        
        if (linkPath === currentCompPath) {
            link.classList.add('active');
            // If it's a submenu item, also activate its parent
            const parentLi = link.closest('li.has-submenu');
            if(parentLi) {
                parentLi.querySelector('a').classList.add('active');
            }
        } else {
            link.classList.remove('active');
        }
    });
    // Ensure "Our Courses" parent link is active if any course subpage is active
    if (currentLocation.includes("/courses/course-")) {
        document.querySelector('header nav ul a[href="courses.html"]')?.classList.add('active');
         // Also make sure the specific course link in submenu is active
        const courseFileName = currentLocation.substring(currentLocation.lastIndexOf('/') + 1);
        document.querySelector(`header nav ul .submenu a[href="courses/${courseFileName}"]`)?.classList.add('active');

    } else if (currentLocation.endsWith("/courses.html")) {
         document.querySelector('header nav ul a[href="courses.html"]')?.classList.add('active');
    }


    // --- Stats Counter ---
    const counters = document.querySelectorAll('.stat-number');
    const speed = 200;

    const animateCounter = (counter) => {
        const target = +counter.getAttribute('data-target');
        let count = 0; // Start from 0
        const inc = target / speed;

        const updateCount = () => {
            if (count < target) {
                count += inc;
                counter.innerText = Math.ceil(count);
                setTimeout(updateCount, 1);
            } else {
                counter.innerText = target; // Ensure target is met exactly
            }
        };
        updateCount();
    };

    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1 // Trigger when 10% is visible
    };

    const observerCallback = (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    };

    if (counters.length > 0) {
        const statsObserver = new IntersectionObserver(observerCallback, observerOptions);
        counters.forEach(counter => {
            counter.innerText = '0'; // Initialize display
            statsObserver.observe(counter);
        });
    }

    console.log("Stechie Kids scripts loaded and initialized!");
});