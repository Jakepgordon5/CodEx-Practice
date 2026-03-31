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
- For Resy/OpenTable/Tock entries, the app now links to provider search results (less maintenance than hardcoded venue URLs).
- `direct` provider entries still use the restaurant's own website URL.
