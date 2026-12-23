# Paper Chart Designer

One bot that turns results into one clear figure for a paper, report or slide.

- **You give:** an Excel or CSV file, or numbers in the chat, and the one thing readers should see. No message yet? The bot suggests one from the data.
- **You get:** PNG and PDF, a caption, and one line on why this kind of chart fits. 58 kinds of chart and diagram. For a web page: 12 kinds of interactive chart in one HTML file, with no download.
- **It refuses:** numbers that are not in your data, and a message your data contradict.

Two skills: `design-figure` (the procedure) and `figure-kit` (the drawing scripts, readable Python kept inside the Markdown). The first figure needs matplotlib; the bot asks once before it downloads it into its own folder.
