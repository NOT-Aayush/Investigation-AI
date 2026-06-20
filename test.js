// test.js

import ollama from "ollama";

const run = async () => {
    const response = await ollama.chat({
        model: "llama3",
        messages: [
            {
                role: "user",
                content: "Say hello"
            }
        ]
    });

    console.log(response);
};

run();