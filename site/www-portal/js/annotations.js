// ANNOTATION INTERACTIONS
// Load all SVG annotations for a page
// Hover to reveal definitions

// ANNOTATION INTERACTIONS
// Automatically discover and initialize annotations on the current page

async function initializeAnnotations() {

    // Find all annotation triggers on this page
    const triggers = document.querySelectorAll('[data-annotation-svg]');
    const background = document.querySelector('#background');

    // Load all SVG annotations
    const initialized = await Promise.all(
        Array.from(triggers).map(async trigger => {

            const file = trigger.dataset.annotationSvg;

            const container = document.getElementById(
                trigger.dataset.annotationContainer
            );

            const definition = document.getElementById(
                trigger.dataset.annotationDefinition
            );

            if (!container || !definition) return null;

            try {
                const response = await fetch(file);

                if (!response.ok) {
                    throw new Error(`Failed to load ${file}`);
                }

                const svg = await response.text();
                container.innerHTML = svg;

                const paths = container.querySelectorAll('path');

                // Initialize SVG paths
                paths.forEach(path => {
                    const length = path.getTotalLength();

                    path.style.strokeDasharray = length;
                    path.style.strokeDashoffset = length;
                    path.style.transition = 'none';
                });

                return {
                    trigger,
                    container,
                    definition,
                    paths
                };

            } catch (error) {
                console.error(error);
                return null;
            }
        })
    );

    // Attach positioning and event listeners
    initialized.filter(Boolean).forEach(pair => {

        const { trigger, container, definition, paths } = pair;

        // Position SVG over trigger
        function positionSVG() {
            const rect = trigger.getBoundingClientRect();
            const type = trigger.dataset.annotationType;
        
            const width = rect.width;
            const height = rect.height;

            container.style.width = `${width}px`;
            // container.style.height = `${height}px`;

            if (type === 'circle') {
                container.style.top = `${rect.top - height}px`;
            }

            if (type === 'underline') {
                container.style.top = `${rect.bottom}px`;
            }

            container.style.left = `${rect.left}px`;
        

        
            
        }

        

        // Position Definition
        function positionDefinition() {
            const rect = trigger.getBoundingClientRect();
            const position = trigger.dataset.definitionPosition;
            const gap = window.innerHeight * 0.1;
        
            const width = definition.offsetWidth;
            const height = definition.offsetHeight;
        
            let left = rect.left + rect.width / 2 - width / 2;
            let top = rect.bottom + gap;
        
            if (position === 'above') {
                top = rect.top - height - gap;
            }
        
            if (position === 'below') {
                top = rect.bottom + gap;
            }
        
            definition.style.left = `${left}px`;
            definition.style.top = `${top}px`;
        }
        
        positionSVG();
        positionDefinition();

        // Draw SVG in
        function drawIn() {
            paths.forEach((path, index) => {
                path.style.transition =
                    `stroke-dashoffset 2s ease ${index * 0.2}s`;

                path.style.strokeDashoffset = 0;
            });
        }

        // Draw SVG out
        function drawOut() {
            paths.forEach(path => {
                path.style.transition =
                    'stroke-dashoffset 0.5s ease';

                path.style.strokeDashoffset =
                    path.getTotalLength();
            });
        }

        // Show definition
        function showDefinition() {
            definition.classList.add('visible');
        }

        // Hide definition
        function hideDefinition() {
            definition.classList.remove('visible');
        }

        // Event listeners
        trigger.addEventListener('mouseenter', () => {
            drawIn();
            showDefinition();

            background.classList.add('zoom-blur');
        });

        trigger.addEventListener('mouseleave', () => {
            drawOut();
            hideDefinition();

            background.classList.remove('zoom-blur');
        });

        // Keep SVG positioned
        window.addEventListener('resize', positionSVG);
        window.addEventListener('scroll', positionSVG);
    });
}

// Initialize after HTML is parsed
document.addEventListener('DOMContentLoaded', initializeAnnotations);
