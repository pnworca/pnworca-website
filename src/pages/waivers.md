---
title: "Race Waivers"
description: "Sign the waiver for a PNWORCA race online before race day. Waiver links for each race on the 2027 calendar, and how signing works."
permalink: "/waivers/"
layout: layouts/page.njk
templateEngineOverride: njk,md
section: waivers
order: 0
---
Every paddler signs the waiver for each race before race day. PNWORCA races use Smartwaiver, so you sign online, on a phone or computer.

## Waivers open now

{% for r in raceCalendar %}{% if r.seasonLinks and r.seasonLinks.waiver and not (r.date | ended) %}
**[{{ r.name }}](/events/{{ r.slug }}/)**, {{ r.date | dayShort }}, {{ r.year }}{% if r.series %} · {{ r.series }}{% endif %}{% if r.host %} · Hosted by {{ r.host }}{% endif %}

[Sign the waiver]({{ r.seasonLinks.waiver }}){% if r.seasonLinks.register %} · [Register]({{ r.seasonLinks.register }}){% endif %}{% if r.seasonLinks.flyer %} · [Race flyer]({{ r.seasonLinks.flyer }}){% endif %}
{% endif %}{% endfor %}

## Races with their own waiver

{% for r in raceCalendar %}{% if r.seasonLinks and r.seasonLinks.waiverNote and not (r.date | ended) %}
**[{{ r.name }}](/events/{{ r.slug }}/)**, {{ r.date | dayShort }}, {{ r.year }}: {{ r.seasonLinks.waiverNote }}
{% endif %}{% endfor %}

## How signing works

- Sign once for each race, at that race's waiver link.
- Pick your club, then check Club Member or Guest Paddler.
- A parent or guardian signs for paddlers under 18, on the same link.
- After you sign, Smartwaiver emails you a link to confirm your signature. If you sign on race day, have your email on your phone.

## Don't see your race?

Waiver links are added here and on each race page as host clubs set them up. Check the [race calendar](/events/) or [contact us](/contact/).

## For host clubs

Send your race waiver from Paddlesport Risk Management to the PNWORCA webmaster through the [contact page](/contact/). We load it into Smartwaiver and send back the signing link for your flyer and registration page. Race directors can see who has signed at any time, including race morning.
