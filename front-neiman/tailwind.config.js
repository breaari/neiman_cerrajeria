/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./index.html"
  ],
  theme: { extend: {
    colors: {
        amarillo:   "#fdcb0f",
        rojo:  "#df2627",
      },} },
  plugins: [],
};
