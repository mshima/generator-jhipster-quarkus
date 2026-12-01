import { TEMPLATES_DOCKER_DIR } from 'generator-jhipster';
import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';
import { mutateData } from 'generator-jhipster/utils';

const renameTo = (ctx, filepath) => `${ctx.dockerServicesDir}${filepath}`.replace('/_eureka_', '').replace('/_consul_', '');

export default class extends BaseApplicationGenerator {
    constructor(args, opts, features) {
        super(args, opts, { ...features, sbsBlueprint: true });
    }

    async beforeQueue() {
        await this.dependsOnBootstrap('docker');
    }

    get [BaseApplicationGenerator.PREPARING]() {
        return this.asPreparingTaskGroup({
            async preparingTemplateTask({ application }) {
                application.dockerServices.push('app');
            },
        });
    }

    get [BaseApplicationGenerator.POST_PREPARING]() {
        return this.asPostPreparingTaskGroup({
            dockerEnvironment({ application }) {
                const { baseName, dockerApplicationEnvironment, dockerDeploymentEnvironment, dockerDeploymentServicePrefix } = application;
                // The app service of app.yml waits for the readiness of the application: 200, else 503
                application.dockerApplicationHealthcheckCommand = String.raw`bash -c 'exec 3<>/dev/tcp/127.0.0.1/${application.serverPort}; printf "GET /management/health/readiness HTTP/1.0\r\nHost: localhost\r\n\r\n" >&3; head -n 1 <&3 | grep -q " 200 "'`;
                mutateData(dockerApplicationEnvironment, {
                    _JAVA_OPTIONS: '-Xmx512m -Xms256m',
                    // The sample secrets of application-secret-samples.properties: never in production
                    QUARKUS_PROFILE: 'prod,api-docs,secret-samples',
                });
                if (application.authenticationTypeOauth2) {
                    const clientId = application.applicationTypeMicroservice ? 'internal' : 'web_app';
                    mutateData(dockerApplicationEnvironment, {
                        QUARKUS_OIDC_AUTH_SERVER_URL: 'http://keycloak:9080/realms/jhipster',
                        QUARKUS_OIDC_CLIENT_ID: clientId,
                        QUARKUS_OIDC_CREDENTIALS_SECRET: clientId,
                    });
                }
                // The hosts of the services: their name in the files of the application, `<application>-<service>` in a
                // deployment
                const addServicesEnvironment = (environment, hostPrefix) => {
                    if (application.databaseTypeSql) {
                        const host = `${hostPrefix}${application.prodDatabaseType}`;
                        mutateData(environment, {
                            QUARKUS_DATASOURCE_JDBC_URL: application.prodJdbcUrl
                                .replace('//localhost', `//${host}`)
                                .replace('@localhost', `@${host}`),
                        });
                    } else if (application.databaseTypeMongodb) {
                        mutateData(environment, {
                            QUARKUS_MONGODB_CONNECTION_STRING: `mongodb://${hostPrefix}mongodb:27017/${baseName}`,
                        });
                    }
                    if (application.cacheProviderRedis) {
                        mutateData(environment, { JHI_CACHE_REDIS_HOST: `${hostPrefix}redis` });
                    }
                };
                addServicesEnvironment(dockerApplicationEnvironment, '');
                addServicesEnvironment(dockerDeploymentEnvironment, dockerDeploymentServicePrefix);
            },
        });
    }

    get [BaseApplicationGenerator.WRITING]() {
        return this.asWritingTaskGroup({
            async writingTemplateTask({ application }) {
                await this.writeFiles({
                    sections: {
                        docker: [
                            {
                                path: TEMPLATES_DOCKER_DIR,
                                renameTo,
                                templates: ['Dockerfile.jvm', 'Dockerfile.native', 'Dockerfile.legacy-jar'],
                            },
                            {
                                path: TEMPLATES_DOCKER_DIR,
                                condition: ctx => ctx.authenticationTypeOauth2,
                                renameTo: () => `${application.srcTestResources}jhipster-realm.json`,
                                templates: ['realm-config/jhipster-realm.json'],
                            },
                        ],
                    },
                    context: application,
                });
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING]() {
        return this.asPostWritingTaskGroup({
            async postWriting({ application }) {
                if (application.authenticationTypeOauth2) {
                    this.editFile(`${application.srcTestResources}jhipster-realm.json`, content =>
                        content.replaceAll('"directAccessGrantsEnabled": false,', '"directAccessGrantsEnabled": true,'),
                    );
                }
            },
        });
    }
}
