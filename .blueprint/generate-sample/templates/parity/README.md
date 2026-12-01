# Backend parity samples

The applications of the backend parity with the JHipster reference application: the same requests are sent to the
JHipster reference application and to the Quarkus one generated from the same JDL, and compared answer by answer.

Each JDL is the one of a case of the parity probes, copied as it is but its `config(jhipster)` block, which the jdl
generator of JHipster does not take:

- `monolith-jwt-errors.jdl`: the error responses and the successful operations (two probes, one application);
- `monolith-jwt-errors-mongodb.jdl`: the same with MongoDB;
- `monolith-jwt-no-client-cors.jdl`: CORS and OPTIONS;
- `microservice-oauth2-parity.jdl`: the callers of a resource server (the case `microservice-oauth2`, renamed apart from the CI sample of that name);
- `monolith-jwt-jdl-entities.jdl`: the entities of the `jdl-entities` of generator-jhipster and every field
  validation, the application JDL of the case followed by its `field-validations.jdl`, whole;
- `monolith-jwt-jdl-entities-mongodb.jdl`: the same for MongoDB, the 15 entities of its case;
- `monolith-session-errors.jdl`: `monolith-jwt-errors.jdl` with the session authentication.

They are disabled: no workflow builds them. Generate one by its name:

```bash
./cli/cli.cjs generate-sample monolith-jwt-errors
```
