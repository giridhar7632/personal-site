---
title: Farmware
summary: Soil moisture from satellite imagery. Built in a 48-hour hackathon with a team spread across time zones. Farmers pick a spot on a map and get a moisture reading from Sentinel-2 data.
year: 2024
role: Team project
stack: [Convex, Next.js, React, Leaflet, Sentinel Hub API]
links:
  - { name: Live app, url: "https://farmware-xi.vercel.app" }
  - { name: Demo video, url: "https://devpost.com/software/farmware-omy1wa" }
  - { name: Source, url: "https://github.com/giridhar7632/farmware" }
weight: 5
---
## How it works

1. The map sends a farm's location and a date range to a Convex action.
2. The action looks for a matching row in the satellite_images table.
3. On a miss, it gets an OAuth token from Sentinel Hub and requests a Sentinel-2 moisture (NDMI) image for that spot.
4. It stores the image in Convex file storage and saves a row, so the same request is a hit next time.
5. On a hit, it skips Sentinel Hub and returns the stored file's URL.
6. The map draws the moisture image with Leaflet.

## Decisions

### Satellite images are cached

A Convex action caches each image, so a repeat request never calls Sentinel Hub again.
