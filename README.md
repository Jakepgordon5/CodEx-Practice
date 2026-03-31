# NYC Open Reservations Map

A lightweight website that overlays NYC restaurant reservation options on a map.

## Run locally

Because the app fetches local JSON, run through a local server:

```bash
python3 -m http.server 8000
```

Then open: <http://localhost:8000>

## Notes

- Data lives in `data/reservations.json`.
- Current "Open now" state is calculated in **America/New_York** time.
- For Resy/OpenTable/Tock entries, the app links to provider search results (less maintenance than hardcoded venue URLs).
- `direct` provider entries still use the restaurant's own website URL.

## Loading many places from Google Maps

You can load many restaurants beyond the sample dataset by using the **Google Places API** button in the sidebar.

1. Create an API key in Google Cloud.
2. Enable **Maps JavaScript API** and **Places API**.
3. Paste your key into the app and click **Load Google places in view**.
4. Pan/zoom the map and reload to fetch places for a new viewport.

> Note: Google Places pagination and quotas apply; this fetches a large viewport subset, not literally every place in NYC in one request.
- For Resy/OpenTable/Tock entries, the app now links to provider search results (less maintenance than hardcoded venue URLs).
- `direct` provider entries still use the restaurant's own website URL.
