npx @tailwindcss/cli -i ./src/input.css -o ./src/output.css --watch

browser-sync start --proxy "localhost:8080" --files "src/output.css, src/fixed.css, *.html, *.js"

bg-blue-700