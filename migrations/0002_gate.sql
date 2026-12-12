-- The follower gate.
--
-- A campaign can put one small ask in front of the resource: paste the link of
-- the X post you came from, then follow the creator. It is a nudge, not a wall:
-- the resource link is always in the page, and with JavaScript off every step is
-- visible at once.
--
-- Existing campaigns keep the direct link ('off'); new ones start gated.
-- A follow is never verified and no identity is attached to a paste.

ALTER TABLE campaigns ADD COLUMN gate TEXT NOT NULL DEFAULT 'off';
