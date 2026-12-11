# Use lightweight Node.js image
FROM node:18-alpine

# Set working directory
WORKDIR /usr/src/app

# 1. Copy Copper Giant directory first (cached whenever Outcrop or server.js changes)
COPY proposal ./proposal

# 2. Copy Outcrop heavy static media layer (~111MB - cached whenever HTML/CSS/JS/JSON changes)
COPY outcrop/assets ./outcrop/assets

# 3. Copy lightweight Outcrop code & data (<500KB - rebuilds and exports in ~1-2 seconds)
COPY outcrop/*.html outcrop/*.css outcrop/*.js outcrop/robots.txt outcrop/sitemap.xml ./outcrop/
COPY outcrop/data ./outcrop/data

# 4. Copy server script last (<60KB)
COPY server.js ./

# Expose port 80
EXPOSE 80

# Start Node server
CMD ["node", "server.js"]
