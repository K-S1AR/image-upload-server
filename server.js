const http = require('http'); 
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {

  // Serve the HTML file when the user visits "/"
  if (req.method === 'GET' && req.url === '/') {
    const filePath = path.join(__dirname, 'server.html');

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        return res.end('Error loading HTML page');
      }

      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  } 

  // ⭐ NEW: Serve static files (like uploaded images)
  else if (req.method === 'GET' && req.url.startsWith('/')) {
    const filePath = path.join(__dirname, decodeURIComponent(req.url));

    if (fs.existsSync(filePath) && fs.lstatSync(filePath).isFile()) {

      // Determine content-type
      const ext = path.extname(filePath).toLowerCase();
      const mime = ext === '.png' ? 'image/png'
                 : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
                 : 'application/octet-stream';

      res.writeHead(200, { 'Content-Type': mime });
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  // Handle upload
  else if (req.method === 'POST' && req.url === '/upload') {

    let body = [];

    req.on('data', chunk => {
      body.push(chunk);
    });

    req.on('end', () => {
      const fullBody = Buffer.concat(body);
      const bodyString = fullBody.toString();

      const contentType = req.headers['content-type'];
      const boundary = '--' + contentType.split('boundary=')[1];

      console.log('Boundary:', boundary);

      const parts = bodyString.split(boundary);

      const filePart = parts.find(part => part.includes('filename='));
      if (!filePart) {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        return res.end('No file found.');
      }

      const [headerPart, dataPart] = filePart.split('\r\n\r\n');

      const match = headerPart.match(/filename="(.+?)"/);
      const filename = match ? match[1] : 'unknown_file';

      console.log('Extracted filename:', filename);

      const headerIndex = fullBody.indexOf('\r\n\r\n') + 4;
      const binaryEnd = fullBody.indexOf(boundary, headerIndex) - 2;
      const fileBinary = fullBody.slice(headerIndex, binaryEnd);

      console.log('Extracted binary file size:', fileBinary.length);

      const savePath = path.join(__dirname, filename);

      fs.writeFile(savePath, fileBinary, err => {
        if (err) {
          console.error('Error saving file:', err);
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          return res.end('Failed to save file.');
        }

        console.log('File saved to:', savePath);

        // Return file path so browser knows where it is
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('/' + encodeURIComponent(filename));
      });
    });
  }

  // Not found
  else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
