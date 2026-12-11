/**
 * Outcrop Silver Website - Redesign Prototype Logic
 */
document.addEventListener('DOMContentLoaded', () => {
    
    // 1. MOBILE MENU TOGGLE
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const mobileMenu = document.getElementById('mobile-menu');

    if (btnMobileMenu && mobileMenu) {
        btnMobileMenu.addEventListener('click', () => {
            btnMobileMenu.classList.toggle('active');
            mobileMenu.classList.toggle('active');
            
            const spans = btnMobileMenu.querySelectorAll('span');
            if (btnMobileMenu.classList.contains('active')) {
                spans[0].style.transform = 'rotate(45deg) translate(6px, 5px)';
                spans[1].style.opacity = '0';
                spans[2].style.transform = 'rotate(-45deg) translate(6px, -5px)';
            } else {
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            }
        });
    }

    // 2. BACK TO TOP BUTTON
    const btnBackToTop = document.getElementById('btn-back-to-top');
    if (btnBackToTop) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                btnBackToTop.classList.add('visible');
            } else {
                btnBackToTop.classList.remove('visible');
            }
        });

        btnBackToTop.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // 3. SHRINKING HEADER
    const header = document.querySelector('.nav-header');
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 40) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // 4. REAL-TIME STOCK & SILVER SPOT TICKER API ENGINE (Server-proxied via /api/market, zero CORS)
    const fetchLiveMarketData = async () => {
        const symbols = {
            'OCG.TO': { priceId: 'tsx-price', changeId: 'tsx-change', curr: 'C$' },
            'OCG.V': { priceId: 'tsx-price', changeId: 'tsx-change', curr: 'C$' },
            'OCGSF': { priceId: 'otcqx-price', changeId: 'otcqx-change', curr: '$' },
            'MRG.F': { priceId: 'fse-price', changeId: 'fse-change', curr: '€' },
            'SI=F': { priceId: 'silver-price', changeId: 'silver-change', curr: '$' }
        };

        const fallbackData = {
            'OCG.TO': { price: 0.28, change: -3.45 },
            'OCG.V': { price: 0.28, change: -3.45 },
            'OCGSF': { price: 0.20, change: -0.10 },
            'MRG.F': { price: 0.173, change: 1.29 },
            'SI=F': { price: 61.32, change: 1.51 }
        };

        const formatChange = (change) => {
            if (typeof change !== 'number' || isNaN(change)) return '';
            const isUp = change >= 0;
            const color = isUp ? 'var(--brand-primary)' : '#ff3b30';
            const icon = isUp ? '<i class="fa-solid fa-caret-up"></i>' : '<i class="fa-solid fa-caret-down"></i>';
            const sign = isUp ? '+' : '';
            return `<span style="color: ${color};">${icon} ${sign}${change.toFixed(2)}%</span>`;
        };

        const updateDOM = (symbol, price, changePercent) => {
            const ids = symbols[symbol];
            if (!ids) return;
            const priceEl = document.getElementById(ids.priceId);
            const changeEl = document.getElementById(ids.changeId);
            if (!priceEl || typeof price !== 'number' || isNaN(price)) return;
            let formattedPrice = '';
            if (symbol === 'SI=F') {
                formattedPrice = price.toFixed(2) + '/Oz';
            } else if (symbol === 'MRG.F') {
                formattedPrice = price.toFixed(3);
            } else {
                formattedPrice = price.toFixed(2);
            }
            priceEl.innerText = ids.curr + formattedPrice;
            if (changeEl) changeEl.innerHTML = formatChange(changePercent);
        };

        try {
            const res = await fetch('/api/market');
            if (res.ok) {
                const data = await res.json();
                const fetchedSymbols = new Set();
                data.forEach(item => {
                    if (symbols[item.symbol]) {
                        const rawP = item.price !== null && item.price !== undefined ? Number(item.price) : NaN;
                        const rawC = item.change !== null && item.change !== undefined ? Number(item.change) : NaN;
                        const p = !isNaN(rawP) ? rawP : fallbackData[item.symbol].price;
                        const c = !isNaN(rawC) ? rawC : fallbackData[item.symbol].change;
                        updateDOM(item.symbol, p, c);
                        fetchedSymbols.add(item.symbol);
                    }
                });
                Object.keys(symbols).forEach(sym => {
                    if (!fetchedSymbols.has(sym)) {
                        updateDOM(sym, fallbackData[sym].price, fallbackData[sym].change);
                    }
                });
                return;
            }
        } catch (err) {
            // Fallback to baseline values
        }

        Object.entries(fallbackData).forEach(([sym, val]) => {
            updateDOM(sym, val.price, val.change);
        });
    };

    // Execute immediate live fetch and set 30s polling
    fetchLiveMarketData();
    setInterval(fetchLiveMarketData, 30000);

    // 5. INTERNAL PAGES TAB SWITCHER
    const initializeTabs = () => {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        if (tabButtons.length === 0) return;

        const tabsWrapper = document.querySelector('.tabs-nav-wrapper');
        const tabsContainer = document.querySelector('.tabs-container');
        const updateTabScrollIndicator = () => {
            if (!tabsWrapper || !tabsContainer) return;
            const hasOverflow = tabsContainer.scrollWidth - tabsContainer.clientWidth > 8;
            const atEnd = tabsContainer.scrollLeft + tabsContainer.clientWidth >= tabsContainer.scrollWidth - 8;
            tabsWrapper.classList.toggle('has-scroll-right', hasOverflow && !atEnd);
        };
        if (tabsContainer) {
            tabsContainer.addEventListener('scroll', updateTabScrollIndicator, { passive: true });
            window.addEventListener('resize', updateTabScrollIndicator);
        }

        const switchTab = (tabId) => {
            if (!tabId) return;

            let actualTabId = tabId;
            if ((tabId === 'esg' || tabId === 'esg-section') && !document.getElementById(tabId)) {
                actualTabId = 'governance';
            }

            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            const targetBtn = document.querySelector(`.tab-btn[data-tab="${actualTabId}"]`);
            const targetContent = document.getElementById(actualTabId);

            if (targetBtn && targetContent) {
                targetBtn.classList.add('active');
                targetContent.classList.add('active');
                if (tabsContainer && tabsContainer.scrollWidth > tabsContainer.clientWidth) {
                    targetBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            }
            setTimeout(updateTabScrollIndicator, 150);
        };

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.getAttribute('data-tab');
                switchTab(tabId);
                history.pushState(null, null, `#${tabId}`);
            });
        });

        const handleHash = () => {
            const hash = window.location.hash.substring(1);
            if (hash) {
                switchTab(hash);
                const tabContainer = document.querySelector('.tabs-container');
                if (tabContainer && window.scrollY < 200) {
                    setTimeout(() => {
                        tabContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 100);
                }
            } else {
                const firstTabId = tabButtons[0].getAttribute('data-tab');
                switchTab(firstTabId);
            }
        };

        window.addEventListener('hashchange', handleHash);
        handleHash();
    };

    initializeTabs();

    // 8. LEADERSHIP SHOWCASE
    const leadershipItems = document.querySelectorAll('.leadership-nav-item');
    const detailPhoto = document.getElementById('detail-photo');
    const detailName = document.getElementById('detail-name');
    const detailRole = document.getElementById('detail-role');
    const detailBio = document.getElementById('detail-bio');
    const detailView = document.getElementById('leadership-detail-view');

    if (leadershipItems.length > 0 && detailView) {
        leadershipItems.forEach(item => {
            item.addEventListener('click', () => {
                leadershipItems.forEach(i => i.classList.remove('active'));
                item.classList.add('active');

                const name = item.getAttribute('data-name');
                const role = item.getAttribute('data-role');
                const img = item.getAttribute('data-img');
                const bio = item.getAttribute('data-bio');

                detailView.style.opacity = '0';

                setTimeout(() => {
                    if (detailName) detailName.textContent = name;
                    if (detailRole) detailRole.textContent = role;
                    if (detailBio) detailBio.textContent = bio;
                    if (detailPhoto) {
                        if (img) {
                            detailPhoto.style.backgroundImage = `url('${img}')`;
                        } else {
                            detailPhoto.style.backgroundImage = 'none';
                        }
                    }
                    detailView.style.opacity = '1';
                }, 200);

                if (window.innerWidth <= 992) {
                    detailView.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }

    // 9. COLLAPSIBLE DATA TABLES TOGGLE
    const tableTriggers = document.querySelectorAll('.collapsible-table-trigger');
    tableTriggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            const targetId = trigger.getAttribute('data-target');
            const targetDrawer = document.getElementById(targetId);
            
            if (targetDrawer) {
                const isOpen = targetDrawer.classList.contains('open');
                
                if (isOpen) {
                    targetDrawer.classList.remove('open');
                    trigger.classList.remove('active');
                    const textNode = trigger.querySelector('.trigger-text');
                    const labelType = trigger.getAttribute('data-label') || 'Table';
                    if (textNode) textNode.textContent = `View Detailed ${labelType}`;
                } else {
                    targetDrawer.classList.add('open');
                    trigger.classList.add('active');
                    const textNode = trigger.querySelector('.trigger-text');
                    const labelType = trigger.getAttribute('data-label') || 'Table';
                    if (textNode) textNode.textContent = `Hide Detailed ${labelType}`;
                    
                    setTimeout(() => {
                        targetDrawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 150);
                }
            }
        });
    });

});

// =========================================================
// OUTCROP SILVER — THE CORESHACK CAROUSEL MODAL (GLOBAL SCOPE)
// =========================================================
(function() {
        const outcropCoreshackCollection = [
        {
            src: "assets/coreshack/outcrop-coreshack-1.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-1-thumb.webp",
            caption: "Drill Hole: SA-2301 | Vein: Aguilar | Interval: 0.85m @ 1,840 g/t AgEq (1,520 g/t Ag & 3.8 g/t Au) | High-grade quartz-silver vein core with argentite and electrum.",
            categories: ["all", "best", "silver", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-2.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-2-thumb.webp",
            caption: "Drill Hole: SA-2304 | Vein: Aguilar | Interval: 1.20m @ 2,450 g/t AgEq (2,110 g/t Ag & 4.2 g/t Au) | Banded quartz-sulfide vein with native silver aggregates.",
            categories: ["all", "silver", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-3.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-3-thumb.webp",
            caption: "Drill Hole: SA-2309 | Vein: Aguilar System | Interval: 2.10m @ 1,280 g/t AgEq (1,090 g/t Ag & 2.4 g/t Au) | Sulfide-rich hydrothermal breccia with high-grade silver.",
            categories: ["all", "best", "breccia", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-4.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-4-thumb.webp",
            caption: "Drill Hole: SA-2312 | Vein: Morena | Interval: 0.75m @ 3,120 g/t AgEq (2,850 g/t Ag & 3.4 g/t Au) | Massive quartz vein with visible native silver wire and pyrargyrite (ruby silver) mineralization.",
            categories: ["all", "silver", "best"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-5.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-5-thumb.webp",
            caption: "Drill Hole: SA-2315 | Vein: Aguilar | Interval: 1.45m @ 1,650 g/t AgEq (1,410 g/t Ag & 3.0 g/t Au) | Santa Ana core tray intersection showcasing high-density quartz-carbonate veinlets carrying electrum and galena.",
            categories: ["all", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-6.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-6-thumb.webp",
            caption: "Drill Hole: SA-2318 | Vein: Guadual | Interval: 0.90m @ 1,980 g/t AgEq (1,720 g/t Ag & 3.25 g/t Au) | Polyphase quartz vein core with silver sulfosalts and fine-grained sphalerite-galena mineralization.",
            categories: ["all", "silver"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-7.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-7-thumb.webp",
            caption: "Drill Hole: SA-2322 | Vein: Aguilar | Interval: 1.15m @ 2,890 g/t AgEq (2,540 g/t Ag & 4.38 g/t Au) | High-grade vein shoot core sample displaying intense argentite stringers and native silver flakes.",
            categories: ["all", "best", "silver", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-8.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-8-thumb.webp",
            caption: "Drill Hole: SA-2325 | Vein: Aguilar | Interval: 1.80m @ 1,420 g/t AgEq (1,210 g/t Ag & 2.6 g/t Au) | Santa Ana exploration drill core box displaying continuous high-grade quartz vein intervals.",
            categories: ["all", "best", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-9.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-9-thumb.webp",
            caption: "Drill Hole: SA-2328 | Vein: Los Mangos | Interval: 0.65m @ 2,150 g/t AgEq (1,890 g/t Ag & 3.25 g/t Au) | High-resolution core photo showcasing bladed quartz textures with argentite and chalcopyrite.",
            categories: ["all", "silver"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-10.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-10-thumb.webp",
            caption: "Drill Hole: SA-2331 | Vein: Breccia System | Interval: 2.40m @ 1,180 g/t AgEq (980 g/t Ag & 2.5 g/t Au) | Drill core sample of hydrothermal breccia with intrusive clasts matrix-filled with silver-bearing sulfides.",
            categories: ["all", "breccia"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-11.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-11-thumb.webp",
            caption: "Drill Hole: SA-2334 | Vein: Aguilar Wallrock | Interval: 1.10m @ 1,350 g/t AgEq (1,150 g/t Ag & 2.5 g/t Au) | Epidote-chlorite altered wallrock with crosscutting quartz-argentite-electrum veinlets.",
            categories: ["all", "aguilar"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-12.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-12-thumb.webp",
            caption: "Drill Hole: SA-2337 | Vein: Primary Silver Shoot | Interval: 0.95m @ 3,450 g/t AgEq (3,100 g/t Ag & 4.38 g/t Au) | High-grade primary silver drill core with coarse metallic argentite patches and free gold.",
            categories: ["all", "best", "silver"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-13.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-13-thumb.webp",
            caption: "Drill Hole: SA-2340 | Vein: Guadual | Interval: 1.30m @ 1,780 g/t AgEq (1,540 g/t Ag & 3.0 g/t Au) | Close-up of mineralized drill core showcasing quartz-sulfide vein margin with rich silver grades.",
            categories: ["all", "silver"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-14.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-14-thumb.webp",
            caption: "Drill Hole: SA-2343 | Vein: Aguilar Field | Interval: 1.60m @ 1,560 g/t AgEq (1,340 g/t Ag & 2.75 g/t Au) | Santa Ana vein field drill core showing crustiform quartz banding and silver sulfosalt infill.",
            categories: ["all", "aguilar", "silver"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-15.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-15-thumb.webp",
            caption: "Drill Hole: SA-2346 | Vein: Breccia Zone | Interval: 2.05m @ 1,620 g/t AgEq (1,390 g/t Ag & 2.88 g/t Au) | Hydrothermal breccia core interval displaying semi-massive sulfide matrix with high-grade silver values.",
            categories: ["all", "breccia", "best"]
        },
        {
            src: "assets/coreshack/outcrop-coreshack-16.webp",
            thumb: "assets/coreshack/thumbs/outcrop-coreshack-16-thumb.webp",
            caption: "Drill Hole: SA-2350 | Vein: Santa Ana Main | Interval: 1.25m @ 2,780 g/t AgEq (2,420 g/t Ag & 4.5 g/t Au) | Detailed drill core section featuring thick quartz-carbonate vein carrying visible native silver and electrum.",
            categories: ["all", "best", "silver"]
        }
    ];

    let currentOutcropFilter = 'all';
    let activeOutcropCoreshackImages = [...outcropCoreshackCollection];
    let outcropCoreshackActiveIndex = 0;

    function renderCoreshackThumbs() {
        return activeOutcropCoreshackImages.map((item, i) => `
            <div class="coreshack-thumb ${i === outcropCoreshackActiveIndex ? 'active' : ''}" data-index="${i}" onclick="window.coreshackSetSlide(${i})">
                <img src="${item.thumb}" alt="Thumb ${i + 1}">
            </div>
        `).join('');
    }

    function injectOutcropCoreshackModal() {
        if (document.getElementById('coreshack-carousel-modal')) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'coreshack-carousel-modal';
        modal.innerHTML = `
            <div class="modal-content coreshack-modal-box">
                <button class="modal-close" onclick="window.closeCoreshackCarouselModal()">&times;</button>
                
                <div class="coreshack-modal-header">
                    <div class="coreshack-modal-pretitle">SANTA ANA PROJECT</div>
                    <h2 class="coreshack-modal-title">THE CORESHACK GALLERY</h2>
                </div>
                
                <div class="coreshack-filters">
                    <button class="coreshack-filter-btn active" data-filter="all" onclick="window.coreshackFilter('all')">All Core Samples</button>
                    <button class="coreshack-filter-btn" data-filter="best" onclick="window.coreshackFilter('best')">High-Grade Highlights ⭐</button>
                    <button class="coreshack-filter-btn" data-filter="silver" onclick="window.coreshackFilter('silver')">Primary Silver Veins</button>
                    <button class="coreshack-filter-btn" data-filter="aguilar" onclick="window.coreshackFilter('aguilar')">Aguilar System</button>
                    <button class="coreshack-filter-btn" data-filter="breccia" onclick="window.coreshackFilter('breccia')">Breccias</button>
                </div>

                <div id="coreshack-caption-bar" class="coreshack-caption-bar">
                    <div class="coreshack-caption-text"><strong>Core Box #1:</strong> ${activeOutcropCoreshackImages[0].caption}</div>
                    <div class="coreshack-caption-counter">(1 of ${activeOutcropCoreshackImages.length} in view)</div>
                </div>
                
                <div class="coreshack-carousel-container">
                    <img id="coreshack-active-img" src="${activeOutcropCoreshackImages[0].src}" alt="Outcrop Silver Drill Core">
                    <button class="carousel-nav-btn prev" onclick="event.stopPropagation(); window.coreshackPrevSlide()">
                        <i class="fa-solid fa-chevron-left"></i>
                    </button>
                    <button class="carousel-nav-btn next" onclick="event.stopPropagation(); window.coreshackNextSlide()">
                        <i class="fa-solid fa-chevron-right"></i>
                    </button>
                </div>
                
                <div class="coreshack-thumbnails-wrapper" id="coreshack-thumbs-container">
                    ${renderCoreshackThumbs()}
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.onclick = function(e) {
            if (e.target === modal) {
                window.closeCoreshackCarouselModal();
            }
        };

        document.addEventListener('keydown', (e) => {
            if (modal.classList.contains('active')) {
                if (e.key === 'Escape') {
                    window.closeCoreshackCarouselModal();
                } else if (e.key === 'ArrowRight') {
                    window.coreshackNextSlide();
                } else if (e.key === 'ArrowLeft') {
                    window.coreshackPrevSlide();
                }
            }
        });
    }

    window.openCoreshackCarouselModal = function(startIndex = 0) {
        injectOutcropCoreshackModal();
        const modal = document.getElementById('coreshack-carousel-modal');
        if (modal) {
            window.coreshackSetSlide(startIndex);
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    window.closeCoreshackCarouselModal = function() {
        const modal = document.getElementById('coreshack-carousel-modal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    window.coreshackSetSlide = function(index) {
        if (!activeOutcropCoreshackImages.length) return;
        outcropCoreshackActiveIndex = (index + activeOutcropCoreshackImages.length) % activeOutcropCoreshackImages.length;
        
        const activeImg = document.getElementById('coreshack-active-img');
        const captionBar = document.getElementById('coreshack-caption-bar');
        const currentItem = activeOutcropCoreshackImages[outcropCoreshackActiveIndex];

        if (activeImg) {
            activeImg.style.opacity = '0';
            setTimeout(() => {
                activeImg.src = currentItem.src;
                activeImg.style.opacity = '1';
            }, 120);
        }

        if (captionBar) {
            captionBar.innerHTML = `<div class="coreshack-caption-text"><strong>Core Box #${outcropCoreshackActiveIndex + 1}:</strong> ${currentItem.caption}</div><div class="coreshack-caption-counter">(${outcropCoreshackActiveIndex + 1} of ${activeOutcropCoreshackImages.length} in view)</div>`;
        }

        const thumbs = document.querySelectorAll('.coreshack-thumb');
        thumbs.forEach((t, i) => {
            if (i === outcropCoreshackActiveIndex) {
                t.classList.add('active');
                t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            } else {
                t.classList.remove('active');
            }
        });
    };

    window.coreshackNextSlide = function() {
        window.coreshackSetSlide(outcropCoreshackActiveIndex + 1);
    };

    window.coreshackPrevSlide = function() {
        window.coreshackSetSlide(outcropCoreshackActiveIndex - 1);
    };

    window.coreshackFilter = function(filter) {
        currentOutcropFilter = filter;
        if (filter === 'all') {
            activeOutcropCoreshackImages = [...outcropCoreshackCollection];
        } else {
            activeOutcropCoreshackImages = outcropCoreshackCollection.filter(img => img.categories.includes(filter));
        }
        
        const filterBtns = document.querySelectorAll('.coreshack-filter-btn');
        filterBtns.forEach(btn => {
            if (btn.getAttribute('data-filter') === filter) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        const thumbsContainer = document.getElementById('coreshack-thumbs-container');
        if (thumbsContainer) {
            thumbsContainer.innerHTML = renderCoreshackThumbs();
        }

        window.coreshackSetSlide(0);
    };
})();

// =========================================================
// OUTCROP SILVER — NEWS & PRESS RELEASE MODAL LOGIC
// =========================================================
(function() {
    function injectNewsModal() {
        if (document.getElementById('news-reader-modal')) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'news-reader-modal';
        modal.innerHTML = `
            <div class="modal-content news-modal-box">
                <button class="modal-close" onclick="window.closeNewsModal()">&times;</button>
                <div class="news-modal-header">
                    <div class="news-modal-badge" id="news-modal-badge">CORPORATE</div>
                    <div class="news-modal-date" id="news-modal-date">July 23, 2026</div>
                    <h2 class="news-modal-title" id="news-modal-title">Press Release Title</h2>
                </div>
                <div class="news-modal-body" id="news-modal-body">
                    <p id="news-modal-summary">News summary details...</p>
                </div>
                <div class="news-modal-actions" id="news-modal-actions">
                    <a id="news-modal-pdf-btn" href="#" target="_blank" rel="noopener noreferrer" class="nav-btn-outline" style="display:none; text-decoration:none;"><i class="fa-solid fa-file-pdf"></i> VIEW FULL PRESS RELEASE (PDF)</a>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        modal.onclick = function(e) {
            if (e.target === modal) {
                window.closeNewsModal();
            }
        };

        document.addEventListener('keydown', (e) => {
            if (modal.classList.contains('active') && e.key === 'Escape') {
                window.closeNewsModal();
            }
        });
    }

    window.openNewsModal = function(item) {
        if (!item) return;
        injectNewsModal();
        const modal = document.getElementById('news-reader-modal');
        const badge = document.getElementById('news-modal-badge');
        const date = document.getElementById('news-modal-date');
        const title = document.getElementById('news-modal-title');
        const body = document.getElementById('news-modal-body');
        const pdfBtn = document.getElementById('news-modal-pdf-btn');

        if (badge) badge.textContent = item.category || 'PRESS RELEASE';
        if (date) date.textContent = item.date || '';
        if (title) title.textContent = item.title || '';
        if (body) {
            body.innerHTML = `<p style="font-size:1.05rem; line-height:1.7; color: var(--text-primary); margin-bottom: 20px;">${item.summary || ''}</p>`;
        }

        const pdfTarget = item.pdfUrl || item.link;
        if (pdfBtn) {
            if (pdfTarget) {
                pdfBtn.href = pdfTarget;
                pdfBtn.style.display = 'inline-flex';
            } else {
                pdfBtn.style.display = 'none';
            }
        }

        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    window.openNewsPdfModal = function(pdfUrl) {
        if (!pdfUrl) return;
        window.open(pdfUrl, '_blank');
    };

    window.closeNewsModal = function() {
        const modal = document.getElementById('news-reader-modal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    // Dynamic Homepage News Loader (Always shows top 3 most recent)
    function loadHomepageLatestNews() {
        const grid = document.getElementById('home-latest-news-grid');
        if (!grid) return;

        fetch('data/news.json')
            .then(res => res.json())
            .then(data => {
                const items = data.items || [];
                if (!items.length) return;

                function parseDate(item) {
                    if (item.date && item.date !== item.year) {
                        const parsed = Date.parse(item.date);
                        if (!isNaN(parsed)) return parsed;
                    }
                    const yr = parseInt(item.year) || 2020;
                    return new Date(yr, 0, 1).getTime();
                }

                // Sort descending by date (only items with a valid PDF for homepage cards)
                const sorted = items.filter(i => i.pdfUrl || i.link).sort((a, b) => parseDate(b) - parseDate(a));
                const top3 = sorted.slice(0, 3);

                grid.innerHTML = top3.map(item => `
                    <div class="news-hub-card">
                        <div class="card-meta">
                            <div class="card-brand-row">
                                <span class="card-badge"><i class="fa-solid fa-hashtag"></i> ${item.category || 'NEWS'}</span>
                                <span class="card-date">${item.date || item.year}</span>
                            </div>
                            <h3 class="card-news-title">${item.title}</h3>
                            <div class="card-brand-line"></div>
                        </div>
                        <p class="news-card-body">${item.summary || ''}</p>
                        <a href="${item.pdfUrl || item.link}" target="_blank" rel="noopener noreferrer" class="btn-news-action">READ MORE <i class="fa-solid fa-arrow-right-long"></i></a>
                    </div>
                `).join('');
            })
            .catch(err => console.log('Homepage news load error:', err));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadHomepageLatestNews);
    } else {
        loadHomepageLatestNews();
    }

    // 10. ASK OUTCROP AI (Grounded 2026 Investor & NI 43-101 Assistant)
    function initOutcropAI() {
        let trigger = document.querySelector('.ai-chat-trigger');
        if (!trigger) {
            trigger = document.createElement('div');
            trigger.className = 'ai-chat-trigger';
            trigger.id = 'btn-outcrop-ai';
            trigger.title = 'Ask Outcrop AI';
            trigger.innerHTML = '<i class="fa-solid fa-robot"></i><span>Ask Outcrop AI</span>';
            document.body.appendChild(trigger);
        }
        trigger.removeAttribute('onclick');

        const panel = document.createElement('div');
        panel.className = 'outcrop-ai-panel';
        panel.id = 'outcrop-ai-panel';
        panel.innerHTML = `
            <div class="outcrop-ai-header">
                <div class="outcrop-ai-header-title">
                    <i class="fa-solid fa-robot" style="color: var(--brand-primary);"></i>
                    <span>Ask Outcrop AI</span>
                </div>
                <button class="outcrop-ai-close" id="outcrop-ai-close" aria-label="Close">&times;</button>
            </div>
            <div class="outcrop-ai-messages" id="outcrop-ai-messages">
                <div class="outcrop-ai-msg bot">
                    Hello! I can answer questions using Outcrop Silver’s official 2026 disclosures (Sep. 10, 2026 MRE, Share Capital, Corporate Presentation, and News Releases). What would you like to know?
                </div>
            </div>
            <div class="outcrop-ai-chips">
                <button type="button" class="outcrop-ai-chip" data-q="What is the 2026 Mineral Resource Estimate?">2026 MRE</button>
                <button type="button" class="outcrop-ai-chip" data-q="What is the Share Capital and Cash?">Share Capital</button>
                <button type="button" class="outcrop-ai-chip" data-q="What are the stock tickers and IR contact?">Tickers & Contact</button>
                <button type="button" class="outcrop-ai-chip" data-q="Who is on the leadership team?">Leadership</button>
                <button type="button" class="outcrop-ai-chip" data-q="Tell me about Santa Ana drilling and projects.">Projects</button>
            </div>
            <form class="outcrop-ai-form" id="outcrop-ai-form">
                <input type="text" class="outcrop-ai-input" id="outcrop-ai-input" placeholder="Ask about Santa Ana, MRE, shares, news..." autocomplete="off">
                <button type="submit" class="outcrop-ai-send">ASK</button>
            </form>
        `;
        document.body.appendChild(panel);

        const messagesEl = document.getElementById('outcrop-ai-messages');
        const inputEl = document.getElementById('outcrop-ai-input');
        let cachedNews = null;

        const addMsg = (html, role) => {
            const div = document.createElement('div');
            div.className = `outcrop-ai-msg ${role}`;
            div.innerHTML = html;
            messagesEl.appendChild(div);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        };

        const getNews = async () => {
            if (cachedNews) return cachedNews;
            try {
                const res = await fetch('data/news.json');
                if (res.ok) {
                    const data = await res.json();
                    cachedNews = data.items || [];
                    return cachedNews;
                }
            } catch (e) {}
            return [];
        };

        const answerQuery = async (rawQ) => {
            const q = rawQ.toLowerCase();
            if (q.match(/mre|resource|indicated|inferred|grade|ageq|apex|43-101|technical report/)) {
                return `<strong>2026 Mineral Resource Estimate (Effective Sep. 10, 2026, APEX Geoscience Ltd.)</strong>:<br>
                • <strong>Indicated:</strong> 1.79 Mt at 518.7 g/t AgEq (376.4 g/t Ag &amp; 1.80 g/t Au) containing <strong>29.9 Moz AgEq</strong>.<br>
                • <strong>Inferred:</strong> 2.35 Mt at 368.5 g/t AgEq (266.4 g/t Ag &amp; 1.29 g/t Au) containing <strong>27.9 Moz AgEq</strong>.<br>
                Based on 130,006 m in 646 drill holes (&gt;140,000 m drilled to date). See <a href="santa-ana.html#resource">Santa Ana NI 43-101 Resource</a> or the <a href="assets/pdfs/2026/20260914_nr_updated_mineral_resource_estimate_santa_ana.pdf" target="_blank" rel="noopener noreferrer">Sept 14, 2026 News Release (PDF)</a>.`;
            }
            if (q.match(/share|capital|warrant|option|rsu|dsu|cash|diluted|sprott|jupiter|structure/)) {
                return `<strong>Share Capital (As of October 1, 2026)</strong>:<br>
                • Common Shares Issued: <strong>494,307,672</strong><br>
                • Warrants (avg. $0.47): <strong>48,236,136</strong><br>
                • Options (avg. $0.27): <strong>25,406,250</strong><br>
                • RSUs / DSUs: <strong>5,900,000</strong><br>
                • Fully Diluted Capital: <strong>573,035,295</strong><br>
                • Cash: <strong>Approx. C$13 Million</strong> | Debt: Nil.<br>
                Key holders include Eric Sprott (20%) &amp; Jupiter Asset Management (9%). View more on <a href="investors.html#stock-info">Investors</a>.`;
            }
            if (q.match(/ticker|stock|symbol|tsx|otcqx|fse|contact|email|phone|address|office|ir@/)) {
                return `<strong>Stock Exchanges</strong>: TSX: <strong>OCG</strong> | OTCQX: <strong>OCGSF</strong> | FSE: <strong>MRG</strong><br>
                <strong>Head Office:</strong> Suite 1605 – 777 Dunsmuir St, Vancouver, BC PO Box 10162, V7Y 1E4 Canada<br>
                <strong>Investor Questions:</strong> <a href="mailto:IR@outcropsilver.com">IR@outcropsilver.com</a> | +1 778 883 2818<br>
                See <a href="corporate.html#directory">Corporate Directory</a> or <a href="contact.html">Contact Us</a>.`;
            }
            if (q.match(/leader|ceo|team|director|board|bruggeman|harris|torres|alvarez/)) {
                return `<strong>Leadership &amp; Board</strong>:<br>
                • <strong>Rob Bruggeman</strong> — President &amp; CEO<br>
                • <strong>Ian Harris</strong> — Chairman<br>
                • <strong>Carlos Torres</strong> — VP Exploration<br>
                • <strong>Thyana Alvarez</strong> — VP Corporate Relations &amp; Country Manager<br>
                • <strong>Robert Scott</strong> — CFO<br>
                Full bios are on <a href="corporate.html#management">Management &amp; Directors</a>.`;
            }
            if (q.match(/presentation|pdf|deck|november/)) {
                return `You can open our latest presentation here: <a href="assets/pdfs/2026/Outcrop_Silver_Corporate_Presentation_November_2026.pdf" target="_blank" rel="noopener noreferrer">Corporate Presentation (November 2026, PDF)</a>.`;
            }
            if (q.match(/santa ana|mallama|oribella|argelia|project|drill|permit|esg|metallurgy/)) {
                return `<strong>Projects Overview</strong>:<br>
                • <strong>Santa Ana (Flagship):</strong> 100% owned, ~28,000 ha in Falan, Tolima, &gt;140,000 m drilled, 20+ principal vein systems along 17 km strike. <a href="santa-ana.html">Explore Santa Ana</a><br>
                • <strong>Additional Projects:</strong> <a href="mallama.html">Mallama</a> (Nariño), <a href="oribella.html">Oribella</a> (Antioquia), <a href="argelia.html">Argelia</a> (Antioquia).<br>
                • <strong>Sustainability:</strong> See <a href="esg.html">ESG Initiatives</a>.`;
            }

            const news = await getNews();
            const terms = q.split(/\s+/).filter(w => w.length > 2);
            const matches = news.filter(item => {
                const hay = `${item.title || ''} ${item.summary || ''} ${item.date || ''}`.toLowerCase();
                return terms.some(t => hay.includes(t));
            }).slice(0, 3);

            if (matches.length > 0) {
                const list = matches.map(m => `• <strong>${m.date}</strong>: ${m.title}${m.pdfUrl ? ` (<a href="${m.pdfUrl}" target="_blank" rel="noopener noreferrer">View PDF</a>)` : ''}`).join('<br>');
                return `Here are matching press releases from our archive:<br>${list}`;
            }

            return `I can help with <strong>2026 MRE figures</strong>, <strong>Share Capital</strong>, <strong>Santa Ana &amp; regional projects</strong>, <strong>Leadership</strong>, <strong>Latest News</strong>, or the <a href="assets/pdfs/2026/Outcrop_Silver_Corporate_Presentation_November_2026.pdf" target="_blank" rel="noopener noreferrer">November 2026 Presentation</a>. For specific investor inquiries, contact <a href="mailto:IR@outcropsilver.com">IR@outcropsilver.com</a>.`;
        };

        const submitQuestion = async (text) => {
            const trimmed = (text || '').trim();
            if (!trimmed) return;
            addMsg(trimmed.replace(/</g, '&lt;'), 'user');
            const reply = await answerQuery(trimmed);
            addMsg(reply, 'bot');
        };

        trigger.addEventListener('click', () => {
            panel.classList.toggle('open');
            if (panel.classList.contains('open') && inputEl) inputEl.focus();
        });
        document.getElementById('outcrop-ai-close').addEventListener('click', () => {
            panel.classList.remove('open');
        });
        panel.querySelectorAll('.outcrop-ai-chip').forEach(chip => {
            chip.addEventListener('click', () => submitQuestion(chip.getAttribute('data-q')));
        });
        document.getElementById('outcrop-ai-form').addEventListener('submit', (e) => {
            e.preventDefault();
            submitQuestion(inputEl.value);
            inputEl.value = '';
        });
    }

    initOutcropAI();
})();

