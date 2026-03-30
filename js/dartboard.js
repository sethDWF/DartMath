/**
 * Dartboard SVG rendering, dart score generation, and animation.
 */
const Dartboard = (() => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const CENTER = 250;
    const BOARD_RADIUS = 230;

    // Standard dartboard number order (clockwise from top)
    const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

    // Ring radii as fraction of board radius
    const RINGS = {
        doubleBullOuter: 0.035,
        singleBullOuter: 0.088,
        innerSingleOuter: 0.47,
        tripleOuter: 0.52,
        outerSingleOuter: 0.87,
        doubleOuter: 0.92,
    };

    // Colors
    const BLACK = '#1a1a1a';
    const CREAM = '#f5e6c8';
    const RED = '#c0392b';
    const GREEN = '#27ae60';
    const WIRE = '#aaa';
    const BOARD_BG = '#2c2c2c';

    // All valid single-dart scores with their segment and multiplier
    let VALID_DARTS = [];

    function initValidDarts() {
        if (VALID_DARTS.length > 0) return;
        // Singles, doubles, triples for 1-20
        for (let seg = 1; seg <= 20; seg++) {
            VALID_DARTS.push({ segment: seg, multiplier: 1, score: seg });
            VALID_DARTS.push({ segment: seg, multiplier: 2, score: seg * 2 });
            VALID_DARTS.push({ segment: seg, multiplier: 3, score: seg * 3 });
        }
        // Bulls
        VALID_DARTS.push({ segment: 25, multiplier: 1, score: 25 });
        VALID_DARTS.push({ segment: 50, multiplier: 2, score: 50 });
    }

    function polarToCart(angle, radius) {
        // angle in radians, 0 = top, clockwise
        const x = CENTER + radius * Math.sin(angle);
        const y = CENTER - radius * Math.cos(angle);
        return { x, y };
    }

    function createSvgElement(tag, attrs) {
        const el = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
            el.setAttribute(k, v);
        }
        return el;
    }

    function drawWedge(svg, innerR, outerR, startAngle, endAngle, fill) {
        const ir = innerR * BOARD_RADIUS;
        const or_ = outerR * BOARD_RADIUS;

        const p1 = polarToCart(startAngle, ir);
        const p2 = polarToCart(endAngle, ir);
        const p3 = polarToCart(endAngle, or_);
        const p4 = polarToCart(startAngle, or_);

        const largeArc = (endAngle - startAngle) > Math.PI ? 1 : 0;

        const d = [
            `M ${p4.x} ${p4.y}`,
            `A ${or_} ${or_} 0 ${largeArc} 1 ${p3.x} ${p3.y}`,
            `L ${p2.x} ${p2.y}`,
            `A ${ir} ${ir} 0 ${largeArc} 0 ${p1.x} ${p1.y}`,
            'Z'
        ].join(' ');

        svg.appendChild(createSvgElement('path', { d, fill, stroke: WIRE, 'stroke-width': '0.5' }));
    }

    function createDartboard(container) {
        const svg = createSvgElement('svg', {
            viewBox: '0 0 500 500',
            xmlns: SVG_NS,
        });

        // Background circle
        svg.appendChild(createSvgElement('circle', {
            cx: CENTER, cy: CENTER, r: BOARD_RADIUS,
            fill: BOARD_BG
        }));

        const segAngle = (2 * Math.PI) / 20;

        // Draw segments
        for (let i = 0; i < 20; i++) {
            const startAngle = i * segAngle - segAngle / 2;
            const endAngle = startAngle + segAngle;
            const isEven = i % 2 === 0;

            // Inner single
            drawWedge(svg, RINGS.singleBullOuter, RINGS.innerSingleOuter, startAngle, endAngle,
                isEven ? BLACK : CREAM);

            // Triple
            drawWedge(svg, RINGS.innerSingleOuter, RINGS.tripleOuter, startAngle, endAngle,
                isEven ? RED : GREEN);

            // Outer single
            drawWedge(svg, RINGS.tripleOuter, RINGS.outerSingleOuter, startAngle, endAngle,
                isEven ? BLACK : CREAM);

            // Double
            drawWedge(svg, RINGS.outerSingleOuter, RINGS.doubleOuter, startAngle, endAngle,
                isEven ? RED : GREEN);
        }

        // Bull rings
        svg.appendChild(createSvgElement('circle', {
            cx: CENTER, cy: CENTER, r: RINGS.singleBullOuter * BOARD_RADIUS,
            fill: GREEN, stroke: WIRE, 'stroke-width': '0.5'
        }));
        svg.appendChild(createSvgElement('circle', {
            cx: CENTER, cy: CENTER, r: RINGS.doubleBullOuter * BOARD_RADIUS,
            fill: RED, stroke: WIRE, 'stroke-width': '0.5'
        }));

        // Wire rings
        const wireRadii = [
            RINGS.singleBullOuter, RINGS.innerSingleOuter,
            RINGS.tripleOuter, RINGS.outerSingleOuter, RINGS.doubleOuter
        ];
        for (const r of wireRadii) {
            svg.appendChild(createSvgElement('circle', {
                cx: CENTER, cy: CENTER, r: r * BOARD_RADIUS,
                fill: 'none', stroke: WIRE, 'stroke-width': '0.8'
            }));
        }

        // Wire lines (segment dividers)
        for (let i = 0; i < 20; i++) {
            const angle = i * segAngle - segAngle / 2;
            const inner = polarToCart(angle, RINGS.singleBullOuter * BOARD_RADIUS);
            const outer = polarToCart(angle, RINGS.doubleOuter * BOARD_RADIUS);
            svg.appendChild(createSvgElement('line', {
                x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y,
                stroke: WIRE, 'stroke-width': '0.8'
            }));
        }

        // Number labels
        const numberRadius = RINGS.doubleOuter * BOARD_RADIUS + 16;
        for (let i = 0; i < 20; i++) {
            const angle = i * segAngle;
            const pos = polarToCart(angle, numberRadius);
            const text = createSvgElement('text', {
                x: pos.x, y: pos.y,
                'text-anchor': 'middle',
                'dominant-baseline': 'central',
                fill: CREAM,
                'font-size': '16',
                'font-family': "'Permanent Marker', sans-serif",
                'font-weight': 'bold'
            });
            text.textContent = NUMBERS[i];
            svg.appendChild(text);
        }

        // Dart markers group (will hold the 3 darts)
        // Uses nested <g> elements: outer for SVG positioning, inner for CSS animation
        const DART_FLIGHT_COLORS = ['#e74c3c', '#3498db', '#2ecc71'];
        const dartsGroup = createSvgElement('g', { id: 'darts-group' });
        for (let i = 0; i < 3; i++) {
            // Outer group: handles position via SVG transform attribute
            const outer = createSvgElement('g', { id: `dart-pos-${i}` });
            // Inner group: handles fly-in animation via CSS
            const inner = createSvgElement('g', { class: 'dart-marker', id: `dart-${i}` });
            // Flight (diamond shape at tail)
            inner.appendChild(createSvgElement('polygon', {
                points: '0,-18 -5,-12 0,-6 5,-12',
                fill: DART_FLIGHT_COLORS[i],
                opacity: '0.9'
            }));
            // Barrel (tapered body)
            inner.appendChild(createSvgElement('polygon', {
                points: '-2,-7 -1.2,4 1.2,4 2,-7',
                fill: '#b0b0b0',
                stroke: '#888', 'stroke-width': '0.3'
            }));
            // Dart point (tip)
            inner.appendChild(createSvgElement('polygon', {
                points: '-1,4 0,9 1,4',
                fill: '#ccc',
                stroke: '#999', 'stroke-width': '0.3'
            }));
            // Impact mark (small dark circle at tip)
            inner.appendChild(createSvgElement('circle', {
                cx: 0, cy: 9, r: 1.5,
                fill: 'rgba(0,0,0,0.5)'
            }));
            outer.appendChild(inner);
            dartsGroup.appendChild(outer);
        }
        svg.appendChild(dartsGroup);

        container.innerHTML = '';
        container.appendChild(svg);
        return svg;
    }

    /**
     * Generate a 3-dart throw with a random total within a difficulty range.
     * @param {number} maxScore - Cannot exceed remaining game score
     * @param {number} rangeMin - Minimum throw total (from difficulty slider)
     * @param {number} rangeMax - Maximum throw total (from difficulty slider)
     * Returns { total, darts: [{ segment, multiplier, score, x, y }, ...] }
     */
    function generateThrow(maxScore, rangeMin, rangeMax) {
        initValidDarts();
        rangeMin = rangeMin || 20;
        rangeMax = rangeMax || 100;
        const maxTotal = Math.min(rangeMax, maxScore);
        const minTotal = Math.min(rangeMin, maxTotal);
        const total = minTotal + Math.floor(Math.random() * (maxTotal - minTotal + 1));

        const darts = decomposeToDarts(total);
        // Assign positions
        for (const dart of darts) {
            const pos = dartPosition(dart);
            dart.x = pos.x;
            dart.y = pos.y;
        }

        return { total, darts };
    }

    function decomposeToDarts(total) {
        // Try to decompose total into 3 valid dart scores
        for (let attempt = 0; attempt < 100; attempt++) {
            const validForD1 = VALID_DARTS.filter(d => d.score <= total - 2);
            if (validForD1.length === 0) break;
            const d1 = validForD1[Math.floor(Math.random() * validForD1.length)];

            const remainder1 = total - d1.score;
            const validForD2 = VALID_DARTS.filter(d => d.score <= remainder1 - 1 && d.score >= 1);
            if (validForD2.length === 0) continue;
            const d2 = validForD2[Math.floor(Math.random() * validForD2.length)];

            const d3Score = total - d1.score - d2.score;
            const d3 = VALID_DARTS.find(d => d.score === d3Score);
            if (d3) {
                return [
                    { ...d1 },
                    { ...d2 },
                    { ...d3 }
                ];
            }
        }

        // Fallback: use simple singles
        const s1 = Math.min(20, Math.floor(total / 3));
        const s2 = Math.min(20, Math.floor((total - s1) / 2));
        const s3 = total - s1 - s2;
        return [
            { segment: s1, multiplier: 1, score: s1 },
            { segment: s2, multiplier: 1, score: s2 },
            { segment: s3, multiplier: 1, score: s3 },
        ];
    }

    function dartPosition(dart) {
        const segAngle = (2 * Math.PI) / 20;

        // Handle bulls
        if (dart.segment === 25) {
            // Single bull
            const angle = Math.random() * 2 * Math.PI;
            const r = (RINGS.doubleBullOuter + RINGS.singleBullOuter) / 2 * BOARD_RADIUS;
            const rJitter = r + (Math.random() - 0.5) * (RINGS.singleBullOuter - RINGS.doubleBullOuter) * BOARD_RADIUS * 0.6;
            return polarToCart(angle, rJitter);
        }
        if (dart.segment === 50) {
            // Double bull
            const angle = Math.random() * 2 * Math.PI;
            const r = RINGS.doubleBullOuter * BOARD_RADIUS * 0.5 * (0.3 + Math.random() * 0.7);
            return polarToCart(angle, r);
        }

        // Find segment index
        const segIdx = NUMBERS.indexOf(dart.segment);
        if (segIdx === -1) return { x: CENTER, y: CENTER };

        const centerAngle = segIdx * segAngle;
        // Random angle within segment (with padding)
        const angleJitter = (Math.random() - 0.5) * segAngle * 0.7;
        const angle = centerAngle + angleJitter;

        // Radial zone based on multiplier
        let innerR, outerR;
        if (dart.multiplier === 3) {
            innerR = RINGS.innerSingleOuter;
            outerR = RINGS.tripleOuter;
        } else if (dart.multiplier === 2) {
            innerR = RINGS.outerSingleOuter;
            outerR = RINGS.doubleOuter;
        } else {
            // Single - randomly in inner or outer single zone
            if (Math.random() < 0.5) {
                innerR = RINGS.singleBullOuter;
                outerR = RINGS.innerSingleOuter;
            } else {
                innerR = RINGS.tripleOuter;
                outerR = RINGS.outerSingleOuter;
            }
        }

        const rFraction = 0.2 + Math.random() * 0.6; // Stay away from edges
        const r = (innerR + rFraction * (outerR - innerR)) * BOARD_RADIUS;

        return polarToCart(angle, r);
    }

    /**
     * Format a dart score for display (e.g., "T20", "D16", "S5", "BULL", "D-BULL").
     */
    function formatDartScore(dart) {
        if (dart.segment === 50) return 'D-BULL';
        if (dart.segment === 25) return 'BULL';
        const prefix = dart.multiplier === 3 ? 'T' : dart.multiplier === 2 ? 'D' : 'S';
        return `${prefix}${dart.segment}`;
    }

    /**
     * Animate 3 darts landing on the board.
     * @param {Array} darts - Array of 3 dart objects with x, y positions
     * @param {Function} onDartLand - Optional callback(dartIndex, dart) called after each dart lands
     * Returns a promise that resolves when all darts have landed.
     */
    function animateDarts(darts, onDartLand) {
        return new Promise(resolve => {
            const boardContainer = document.getElementById('dartboard-container');

            // Reset all darts: hide inner (animation), move outer off-screen
            for (let i = 0; i < 3; i++) {
                const inner = document.getElementById(`dart-${i}`);
                const outer = document.getElementById(`dart-pos-${i}`);
                inner.classList.remove('dart-land');
                inner.style.animation = 'none';
                outer.setAttribute('transform', `translate(${CENTER}, ${CENTER})`);
            }

            // Force reflow
            document.getElementById('dart-0').offsetHeight;

            // Stagger dart landings
            darts.forEach((dart, i) => {
                setTimeout(() => {
                    const inner = document.getElementById(`dart-${i}`);
                    const outer = document.getElementById(`dart-pos-${i}`);
                    const rotation = Math.floor(Math.random() * 360);

                    // Position outer group at target with random rotation (SVG attribute)
                    outer.setAttribute('transform',
                        `translate(${dart.x}, ${dart.y}) rotate(${rotation})`);

                    // Trigger fly-in animation on inner group (CSS)
                    inner.style.animation = 'none';
                    inner.offsetHeight;
                    inner.style.animation = '';
                    inner.classList.add('dart-land');

                    // Board shake on impact
                    boardContainer.classList.remove('board-shake');
                    boardContainer.offsetHeight;
                    boardContainer.classList.add('board-shake');
                    boardContainer.addEventListener('animationend', () => {
                        boardContainer.classList.remove('board-shake');
                    }, { once: true });

                    // Notify per-dart callback
                    if (onDartLand) {
                        setTimeout(() => onDartLand(i, dart), 200);
                    }

                    if (i === 2) {
                        setTimeout(resolve, 500);
                    }
                }, i * 600);
            });
        });
    }

    /**
     * Clear darts from the board.
     */
    function clearDarts() {
        for (let i = 0; i < 3; i++) {
            const inner = document.getElementById(`dart-${i}`);
            const outer = document.getElementById(`dart-pos-${i}`);
            if (inner) {
                inner.classList.remove('dart-land');
                inner.style.animation = 'none';
            }
            if (outer) {
                outer.setAttribute('transform', `translate(${CENTER}, ${CENTER})`);
            }
        }
    }

    return { createDartboard, generateThrow, animateDarts, clearDarts, formatDartScore };
})();
