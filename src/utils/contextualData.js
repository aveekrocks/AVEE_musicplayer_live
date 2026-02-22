
// Mock data generator for contextual cards
export const getContextualData = (track) => {
    if (!track) return null;

    const facts = [
        "Did you know? This track was recorded in a single take.",
        "The artist wrote this song while traveling through Europe.",
        "This track features a hidden sample from a 1950s jazz record.",
        "The bassline was inspired by the sound of a subway train.",
        "It took 3 years to finalize the production of this masterpiece.",
        "This song was originally intended for a different album.",
        "Critics described this as a 'genre-defying anthem'.",
        "The lyrics are based on a poem the artist wrote in high school.",
        "Uses a rare vintage synthesizer for the main melody.",
        "The background vocals were recorded in a hallway for natural reverb."
    ];

    const types = ['Trivia', 'Story', 'Production Note', 'Behind the Scenes'];

    // Deterministic "random" based on track ID to keep it consistent for the same track
    const charCode = track.id ? track.id.charCodeAt(0) : 0;
    const factIndex = (charCode + (track.name ? track.name.length : 0)) % facts.length;
    const typeIndex = (charCode) % types.length;

    return {
        type: types[typeIndex],
        content: facts[factIndex]
    };
};
