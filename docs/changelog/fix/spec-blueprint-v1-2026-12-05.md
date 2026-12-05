# Spec version blueprint/v1

## Summary

`astropods.yml` declared an outdated spec version. `blueprint/v1` is the only version the spec defines, and astro-spec now rejects every other value (astropods/astro-spec#44). A CLI on that release fails `ast` commands on this project until the value changes.

## Design

`spec:` changes to `blueprint/v1`. No other field changes: the file parses unchanged under the stricter parser.

## Migration

None. Deployed agents are not affected, because the platform does not check the spec version of a stored blueprint.
