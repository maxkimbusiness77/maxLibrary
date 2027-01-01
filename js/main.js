'use strict';

// ========================================
// 1. DOM Elements & Global State
// ========================================

const sections = document.querySelectorAll('.collection');
const status = document.querySelector('#status');
const dialog = document.querySelector('#book-dialog');
const dialogContent = document.querySelector('#dialog-content');
const closeButton = document.querySelector('#close-dialog');
const filters = document.querySelector('#filters');

let items = [];
let filter = 'all';


// ========================================
// 2. Category Utilities
// ========================================

function categories(item) {

    const original = item.categories || [item.category];

    const result = original
        .filter(Boolean)
        .map(category => {
            return category === 'ebook' ? 'book' : category;
        });

    return [...new Set(result)];
}


function categoryLabel(item) {

    return categories(item)
        .map(category => category.toUpperCase())
        .join(' · ');
}


// ========================================
// 3. DOM Element Helper
// ========================================

function node(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = text;
    }

    return element;
}


// ========================================
// 4. Render Content
// ========================================

function render() {

    for (const section of sections) {

        const shelf = section.querySelector('.shelf');
        const empty = section.querySelector('.empty');

        if (!shelf) {
            console.warn('Shelf not found:', section);
            continue;
        }

        shelf.replaceChildren();

        const filteredItems = items.filter(item => {

            return (
                item.group === section.dataset.group &&
                (
                    filter === 'all' ||
                    categories(item).includes(filter)
                )
            );
        });

        for (const item of filteredItems) {

            const button = node('button', 'book');

            button.type = 'button';

            const title = node('h2', '', item.title);

            const small = node(
                'small',
                '',
                categoryLabel(item)
            );

            button.append(
                makeCover(item),
                title,
                small
            );

            button.onclick = () => {
                openBook(item);
            };

            shelf.append(button);
        }

        shelf.scrollLeft = 0;

        if (empty) {
            empty.hidden = filteredItems.length > 0;
        }
    }
}


// ========================================
// 5. Load JSON Content
// ========================================

async function loadContents() {

    try {

        const response = await fetch('data/contents.json');

        if (!response.ok) {
            throw new Error('콘텐츠 로드 실패');
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error('잘못된 JSON 데이터 형식');
        }

        items = data;

        render();

        syncUrl();

    } catch (error) {

        console.error(error);

        if (status) {
            status.textContent =
                '콘텐츠를 불러오지 못했습니다.';
        }
    }
}


// ========================================
// 6. Content Filter
// ========================================

if (filters) {

    filters.addEventListener('click', event => {

        const button = event.target.closest(
            'button[data-filter]'
        );

        if (!button) return;

        filter = button.dataset.filter;

        const buttons = filters.querySelectorAll('button');

        for (const item of buttons) {

            item.setAttribute(
                'aria-pressed',
                String(item === button)
            );
        }

        render();
    });
}


// ========================================
// 7. Book Cover Generator
// ========================================

function makeCover(item) {

    const wrap = node('div', 'book-stage');

    const volume = node('div', 'volume');

    const validStyles = [
        'classic',
        'minimal',
        'modern'
    ];

    const style = validStyles.includes(item.coverStyle)
        ? item.coverStyle
        : 'classic';

    const front = node('div', `front ${style}`);


    // Cover Colors

    volume.style.setProperty(
        '--cover',
        item.coverColor || '#344e40'
    );

    volume.style.setProperty(
        '--ink',
        item.textColor || '#fff'
    );


    // Cover Text

    front.append(
        node('span', 'edition', 'MYW EDITIONS'),
        node('strong', 'cover-title', item.title),
        node('span', 'subtitle', item.subtitle),
        node('span', 'edition', item.author)
    );


    // Actual Cover Image

    if (item.image) {

        const image = node('img', 'actual-cover');

        image.src = item.image;

        image.alt = item.title;

        image.draggable = false;

        image.onerror = () => {
            image.remove();
        };

        front.append(image);
    }


    // Book Structure

    volume.append(
        node('div', 'paper'),
        front
    );

    wrap.append(volume);

    return wrap;
}


// ========================================
// 8. Platform Links & File Downloads
// ========================================

function makeLinks(item) {

    const links = node('div', 'links');

    const groups = new Map();


    // Link Categories

    const types = {

        book: 'Books · 전자책',

        course: 'Courses · 온라인 강의',

        free: 'Free · 무료 자료',

        download: 'Downloads · 파일 다운로드',

        other: 'Other · 기타 링크'
    };


    // Create Links

    for (const link of item.links || []) {

        let url;

        if (!link.url) continue;


        // Support Absolute & Relative URLs

        try {

            url = new URL(
                link.url,
                document.baseURI
            );

            if (!['http:', 'https:'].includes(url.protocol)) {
                continue;
            }

        } catch (error) {

            console.warn('Invalid URL:', link.url);

            continue;
        }


        // Determine Link Type

        const type = Object.hasOwn(types, link.type)
            ? link.type
            : 'other';


        // Check Download Type

        const isDownload =
            link.download === true ||
            type === 'download';


        // Check Same Origin

        const isSameOrigin =
            url.origin === window.location.origin;


        // Create Anchor

        const anchor = node('a', 'platform');

        anchor.href = url.href;


        // Internal File Download

        if (isDownload && isSameOrigin) {

            anchor.download = link.filename || '';

            anchor.classList.add('download');

        } else {

            // External Link or Preview

            anchor.target = '_blank';

            anchor.rel = 'noopener noreferrer';
        }


        // Link Text & Symbol

        anchor.append(

            node(
                'span',
                '',
                link.name || url.hostname
            ),

            node(
                'span',
                '',
                isDownload && isSameOrigin ? '↓' : '↗'
            )
        );


        // Group Links

        if (!groups.has(type)) {

            groups.set(type, []);
        }

        groups.get(type).push(anchor);
    }


    // Render Link Groups

    for (const type of Object.keys(types)) {

        if (!groups.has(type)) continue;

        const group = node('section', 'link-group');

        group.append(

            node('h4', '', types[type]),

            ...groups.get(type)
        );

        links.append(group);
    }


    // Empty Link Message

    if (!links.children.length) {

        links.append(

            node(
                'p',
                '',
                '등록된 플랫폼 링크가 없습니다.'
            )
        );
    }

    return links;
}


// ========================================
// 9. Book Detail Modal
// ========================================

function openBook(item, updateUrl = true) {

    if (!dialog || !dialogContent) return;


    // Clear Previous Content

    dialogContent.replaceChildren();


    // Book Information

    const info = node('div', 'book-info');

    const title = node('h2', '', item.title);

    title.id = 'dialog-title';


    info.append(

        node('small', '', categoryLabel(item)),

        title,

        node('p', '', item.author),

        node('p', '', item.description),

        node('h3', '', 'Available on'),

        makeLinks(item)
    );


    // Render Modal

    dialogContent.append(

        makeCover(item),

        info
    );


    // Open Modal

    if (!dialog.open) {

        dialog.showModal();
    }


    // Update Book URL

    if (updateUrl && item.id != null) {

        const url = new URL(window.location.href);

        const bookId = String(item.id);

        if (url.searchParams.get('book') !== bookId) {

            url.searchParams.set(
                'book',
                bookId
            );

            history.pushState(
                null,
                '',
                url
            );
        }
    }
}


// ========================================
// 10. Book URL Navigation
// ========================================

function syncUrl() {

    if (!dialog) return;

    const params = new URLSearchParams(
        window.location.search
    );

    const bookId = params.get('book');


    // No Book Parameter

    if (!bookId) {

        if (dialog.open) {

            dialog.close();
        }

        return;
    }


    // Find Book by ID

    const item = items.find(item => {

        return String(item.id) === bookId;
    });


    // Open Selected Book

    if (item) {

        openBook(item, false);

    } else if (dialog.open) {

        dialog.close();
    }
}


// Browser Back / Forward

window.addEventListener(
    'popstate',
    syncUrl
);


// ========================================
// 11. Modal Close Events
// ========================================

function closeBook() {

    if (dialog && dialog.open) {

        dialog.close();
    }
}


// Close Button

if (closeButton) {

    closeButton.addEventListener('click', event => {

        event.preventDefault();

        closeBook();
    });
}


if (dialog) {


    // Close When Clicking Outside

    dialog.addEventListener('click', event => {

        if (event.target !== dialog) return;

        const rect = dialog.getBoundingClientRect();

        const outside =

            event.clientX < rect.left ||

            event.clientX > rect.right ||

            event.clientY < rect.top ||

            event.clientY > rect.bottom;

        if (outside) {

            closeBook();
        }
    });


    // Restore URL When Modal Closes

    dialog.addEventListener('close', () => {

        if (dialog.open) return;

        const url = new URL(window.location.href);

        if (url.searchParams.has('book')) {

            url.searchParams.delete('book');

            history.replaceState(
                null,
                '',
                url
            );
        }
    });
}


// ========================================
// 12. Gallery Navigation & Interaction
// ========================================

function initGallery() {

    for (const section of sections) {

        const shelf = section.querySelector('.shelf');

        if (!shelf) continue;


        // Previous / Next Buttons

        const buttons = section.querySelectorAll('[data-dir]');

        for (const button of buttons) {

            button.onclick = () => {

                shelf.scrollBy({

                    left:
                        Number(button.dataset.dir) *
                        shelf.clientWidth *
                        0.75,

                    behavior: matchMedia(
                        '(prefers-reduced-motion: reduce)'
                    ).matches
                        ? 'auto'
                        : 'smooth'
                });
            };
        }


        // Vertical Wheel to Horizontal Scroll

        shelf.addEventListener('wheel', event => {

            if (
                Math.abs(event.deltaY) <=
                Math.abs(event.deltaX)
            ) {
                return;
            }

            const distance = event.deltaY * (

                event.deltaMode === 1
                    ? 16

                    : event.deltaMode === 2
                        ? shelf.clientWidth

                        : 1
            );

            const canScroll =

                (
                    distance < 0 &&
                    shelf.scrollLeft > 0
                )

                ||

                (
                    distance > 0 &&

                    shelf.scrollLeft <
                    shelf.scrollWidth -
                    shelf.clientWidth - 1
                );

            if (canScroll) {

                event.preventDefault();

                shelf.scrollLeft += distance;
            }

        }, { passive: false });


        // Mouse Drag Scrolling

        let start = null;

        let initial = 0;

        let moved = false;


        shelf.addEventListener('pointerdown', event => {

            if (
                event.pointerType !== 'mouse' ||
                event.button !== 0
            ) {
                return;
            }

            start = event.clientX;

            initial = shelf.scrollLeft;

            moved = false;
        });


        window.addEventListener('pointermove', event => {

            if (start === null) return;

            const distance = event.clientX - start;

            if (Math.abs(distance) > 6 || moved) {

                moved = true;

                shelf.classList.add('dragging');

                shelf.scrollLeft = initial - distance;
            }
        });


        // End Drag

        function endDrag() {

            start = null;

            shelf.classList.remove('dragging');
        }


        window.addEventListener(
            'pointerup',
            endDrag
        );

        window.addEventListener(
            'pointercancel',
            endDrag
        );

        window.addEventListener(
            'blur',
            endDrag
        );


        // Prevent Accidental Click After Drag

        shelf.addEventListener('click', event => {

            if (moved && event.detail !== 0) {

                event.preventDefault();

                event.stopPropagation();

                moved = false;
            }

        }, true);


        // Disable Native Drag

        shelf.addEventListener('dragstart', event => {

            event.preventDefault();
        });
    }
}


// ========================================
// 13. Application Initialization
// ========================================

initGallery();

loadContents();