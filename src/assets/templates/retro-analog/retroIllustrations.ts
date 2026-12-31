export const RETRO_ILLUSTRATIONS = {
    camera: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 160">
            <defs>
                <linearGradient id="cameraBody" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#F5D98D"/>
                    <stop offset="100%" stop-color="#DDAE4C"/>
                </linearGradient>
                <radialGradient id="cameraLens">
                    <stop offset="0%" stop-color="#7894A1"/>
                    <stop offset="55%" stop-color="#405967"/>
                    <stop offset="100%" stop-color="#29251F"/>
                </radialGradient>
            </defs>

            <g stroke="#29251F" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
                <!-- Camera body -->
                <path d="M29 49 Q29 39 40 39 H75 L89 24 H137 L151 39 H181 Q192 39 192 51 V125 Q192 137 180 137 H41 Q29 137 29 125 Z"
                    fill="url(#cameraBody)"/>

                <!-- Top viewfinder -->
                <path d="M85 24 L94 12 H132 L141 24"
                    fill="#D9533D"/>

                <rect x="91" y="13" width="44" height="12" rx="3"
                    fill="#D9533D"/>

                <!-- Camera top details -->
                <rect x="43" y="29" width="27" height="10" rx="3"
                    fill="#7894A1"/>

                <circle cx="166" cy="34" r="8" fill="#D9533D"/>
                <circle cx="166" cy="34" r="3" fill="#F0E8D8"/>

                <!-- Lens outer ring -->
                <circle cx="111" cy="86" r="42" fill="#F0E8D8"/>
                <circle cx="111" cy="86" r="35" fill="#29251F"/>
                <circle cx="111" cy="86" r="29" fill="#7894A1"/>
                <circle cx="111" cy="86" r="22" fill="url(#cameraLens)"/>
                <circle cx="111" cy="86" r="13" fill="#29251F"/>
                <circle cx="104" cy="78" r="5" fill="#F0E8D8" stroke="none"/>

                <!-- Lens engraved details -->
                <path d="M88 57 L94 62 M128 57 L134 62 M88 115 L94 110 M128 115 L134 110"
                    fill="none" stroke="#E8BB52" stroke-width="3"/>

                <!-- Flash and details -->
                <rect x="151" y="55" width="25" height="15" rx="3"
                    fill="#F0E8D8"/>
                <path d="M156 62 H171" stroke="#D9533D" stroke-width="2"/>

                <circle cx="51" cy="58" r="5" fill="#D9533D"/>
                <path d="M43 119 H65 M157 119 H178"
                    fill="none" stroke="#D9533D" stroke-width="3"/>

                <!-- Bottom detail -->
                <path d="M70 145 Q111 153 152 145"
                    fill="none" stroke="#D9533D" stroke-width="3"/>
            </g>

            <!-- Hand-drawn sparkle -->
            <path d="M204 28 L208 39 L219 43 L208 47 L204 58 L200 47 L189 43 L200 39 Z"
                fill="#E8BB52" stroke="#29251F" stroke-width="2"/>
        </svg>
    `,

    filmReel: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
            <g stroke="#29251F" stroke-width="4" stroke-linejoin="round">
                <!-- Outer reel -->
                <circle cx="70" cy="70" r="60" fill="#D9533D"/>

                <!-- Inner rings -->
                <circle cx="70" cy="70" r="48"
                    fill="none" stroke="#F0E8D8" stroke-width="2"
                    stroke-dasharray="4 5"/>

                <!-- Film holes -->
                <circle cx="70" cy="34" r="13" fill="#F0E8D8"/>
                <circle cx="103" cy="59" r="13" fill="#F0E8D8"/>
                <circle cx="90" cy="98" r="13" fill="#F0E8D8"/>
                <circle cx="50" cy="98" r="13" fill="#F0E8D8"/>
                <circle cx="37" cy="59" r="13" fill="#F0E8D8"/>

                <!-- Center -->
                <circle cx="70" cy="70" r="14" fill="#E8BB52"/>
                <circle cx="70" cy="70" r="6" fill="#29251F"/>

                <!-- Highlight -->
                <path d="M31 34 Q43 19 59 15"
                    fill="none" stroke="#F0E8D8" stroke-width="3"
                    stroke-linecap="round"/>
            </g>
        </svg>
    `,

    star: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <path d="M50 5
                L60 34
                L91 35
                L67 54
                L76 85
                L50 67
                L24 85
                L33 54
                L9 35
                L40 34 Z"
                fill="#E8BB52"
                stroke="#29251F"
                stroke-width="4"
                stroke-linejoin="round"/>

            <path d="M50 20 L55 39 L74 40 L59 52 L65 70 L50 59 L35 70 L41 52 L26 40 L45 39 Z"
                fill="none"
                stroke="#F0E8D8"
                stroke-width="2"/>
        </svg>
    `,

    dateStamp: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 90">
            <g transform="rotate(-4 110 45)">
                <!-- Stamp border -->
                <rect x="5" y="7" width="210" height="76" rx="3"
                    fill="#F0E8D8"
                    fill-opacity="0.15"
                    stroke="#D9533D"
                    stroke-width="3"
                    stroke-dasharray="6 3"/>

                <rect x="11" y="13" width="198" height="64" rx="2"
                    fill="none"
                    stroke="#D9533D"
                    stroke-width="1.5"/>

                <!-- Main text -->
                <text x="110" y="42"
                    text-anchor="middle"
                    font-family="monospace"
                    font-size="21"
                    font-weight="bold"
                    letter-spacing="3"
                    fill="#D9533D">MEMORY</text>

                <path d="M37 49 H183"
                    stroke="#D9533D"
                    stroke-width="1.5"
                    stroke-dasharray="3 2"/>

                <text x="110" y="63"
                    text-anchor="middle"
                    font-family="monospace"
                    font-size="10"
                    font-weight="bold"
                    letter-spacing="2"
                    fill="#29251F">PRINTED ON FILM</text>
            </g>
        </svg>
    `,
} as const;
