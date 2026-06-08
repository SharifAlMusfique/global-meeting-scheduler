# Orbit Meet

Orbit Meet is a lightweight time-zone-aware meeting booking manager MVP. It helps distributed teams find overlapping working hours, rank fair meeting slots, and share booking links that automatically display in the viewer's local timezone.

## What is included

- Participant selection with sample calendar data across multiple regions
- Overlap heatmap for the next 3, 5, or 7 days
- AI-style slot ranking based on availability, comfort window, and fairness load
- Booking links encoded with UTC timestamps and participant context
- Local-time reminder preview for every selected attendee
- Lightweight meeting hub with agenda and participant notes

## How to run

Open `index.html` in a browser.

No install step is required.

## Notes

- Calendar sync is mocked with sample participant data in `app.js`.
- The MVP stores canonical slot times in UTC and converts them at render time with the browser's `Intl` APIs.
- Real integrations would plug into the `participants` data model and replace mock busy windows with live calendar availability.
