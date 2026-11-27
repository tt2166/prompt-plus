const list = (text: string): ReadonlyArray<string> => text.trim().split(/\s+/);

export const PROMPT_WORDS: ReadonlyArray<string> = list(`
illustration illustrated illustrate image picture portrait landscape scene sketch drawing painting poster sticker storybook comic panel
watercolour watercolor gouache pastel pencil charcoal crayon collage ink acrylic linocut woodcut
background foreground composition perspective silhouette texture pattern gradient outline shading highlight shadow shadows reflection
colour colours colourful palette vibrant muted saturated monochrome bright brightly pale deep rich warm warmer cool cooler soft softly bold
light lighting sunlight sunrise sunset twilight dusk dawn daylight moonlight moonlit candlelight glow glowing shimmer sparkle misty foggy
hazy cloudy rainy snowy stormy sunny windy breezy autumn winter spring summer morning afternoon evening night midnight
child children family mother father daughter brother sister grandma grandmother grandfather friend friends neighbour neighbours
puppy kitten rabbit fox bear owl bird birds butterfly butterflies dragon dinosaur robot fairy wizard
garden kitchen bedroom bathroom lounge living window doorway balcony rooftop street footpath driveway backyard playground park forest
woodland meadow field mountain mountains river lake ocean beach seaside island village town city market cafe bakery library classroom
bicycle scooter skateboard umbrella backpack lantern kite balloon balloons blanket teapot bookshelf wheelbarrow rubbish recycling
tree trees leaves flowers blossoms grass clouds stars rainbow puddle puddles snowflakes fireflies
cozy cosy playful cheerful dreamy gentle quiet peaceful calm magical whimsical nostalgic mysterious curious adventurous sleepy happy
tiny little small large giant tall round fluffy fuzzy shiny rusty wooden woollen knitted striped spotted patterned handmade
close closeup wide angle overhead aerial detailed simple minimal textured painterly cinematic realistic stylised cartoon
taking bringing pushing pulling climbing jumping dancing reading drawing cooking baking planting watering waving hugging dreaming
`);
