# Spec version blueprint/v1

## Summary

`astropods.yml` declared an outdated spec version. `blueprint/v1` is the only version the spec defines. With astropods/astro-spec#44, `ast` warns on any other value, and a later release rejects it.

## Design

`spec:` changes to `blueprint/v1`. No other field changes: the file parses unchanged under the stricter parser.

## Migration

None. Deployed agents are not affected, because the platform does not check the spec version of a stored blueprint.
