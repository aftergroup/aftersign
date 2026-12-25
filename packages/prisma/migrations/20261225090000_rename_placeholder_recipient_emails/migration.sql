-- Placeholder recipients of templates had an address at the domain of the upstream project.
UPDATE "Recipient"
SET "email" = regexp_replace("email", '@documenso\.com$', '@sign.aftergroup.org', 'i')
WHERE "email" ~* '^(recipient\.[0-9]+|direct\.link)@documenso\.com$';
