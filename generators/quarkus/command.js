import chalk from 'chalk';
import { asCommand } from 'generator-jhipster';
import { command as commonCommand } from 'generator-jhipster/generators/common';
import { command as springBootCommand } from 'generator-jhipster/generators/spring-boot';

const { applicationType } = commonCommand.configs;
const { defaultPackaging, jwtSecretKey, rememberMeKey } = springBootCommand.configs;

export default asCommand({
    configs: {
        applicationType,
        defaultPackaging,
        serverPort: {
            ...springBootCommand.configs.serverPort,
            prompt: gen => ({
                when: answers =>
                    ['gateway', 'microservice'].includes(answers.applicationType ?? gen.jhipsterConfigWithDefaults.applicationType),
                type: 'input',
                validate: input => (/^([0-9]*)$/.test(input) ? true : 'This is not a valid port number.'),
                message:
                    'As you are running in a microservice architecture, on which port would like your server to run? It should be unique to avoid port conflicts.',
                default: answers =>
                    (answers.applicationType ?? gen.jhipsterConfigWithDefaults.applicationType) === 'microservice' ? 8081 : 8080,
            }),
            scope: 'storage',
        },
        jwtSecretKey,
        rememberMeKey,
        csrfKey: {
            description: 'The key of the signature of the CSRF tokens not kept by a session (session, and OAuth2 outside a microservice)',
            cli: {
                type: String,
                hide: true,
            },
            jdl: {
                type: 'string',
                tokenType: 'STRING',
                tokenValuePattern: /^\S+$/,
                quoted: true,
            },
            scope: 'storage',
        },
        authenticationType: {
            ...springBootCommand.configs.authenticationType,
            description: 'Provide authentication type for the application when skipping server side generation',
            cli: {
                name: 'auth',
                type: String,
            },
            prompt: (gen, config) => ({
                type: 'list',
                message: `Which ${chalk.yellow('*type*')} of authentication would you like to use?`,
                // The session of the server is the login of a monolith, which serves its client
                choices: answers =>
                    (answers.applicationType ?? gen.jhipsterConfigWithDefaults.applicationType) === 'monolith'
                        ? config.choices
                        : config.choices.filter(choice => choice.value !== 'session'),
            }),
            choices: [
                { value: 'jwt', name: 'JWT authentication (stateless, with a token)' },
                { value: 'oauth2', name: 'OAuth 2.0 / OIDC Authentication (stateful, generated with Keycloak)' },
                { value: 'session', name: 'HTTP Session Authentication (stateful, the session kept by the server)' },
            ],
            scope: 'storage',
        },
        databaseType: {
            ...springBootCommand.configs.databaseType,
            prompt: {
                type: 'list',
                message: `Which ${chalk.yellow('*type*')} of database would you like to use?`,
                default: 'sql',
            },
            choices: [
                { value: 'sql', name: 'SQL (SQL databases)' },
                { value: 'mongodb', name: 'MongoDB' },
                { value: 'no', name: 'No database' },
            ],
            scope: 'storage',
        },
        prodDatabaseType: {
            ...springBootCommand.configs.prodDatabaseType,
            prompt: gen => ({
                when: answers => (answers.databaseType ?? gen.jhipsterConfigWithDefaults.databaseType) === 'sql',
                type: 'list',
                message: `Which ${chalk.yellow('*production*')} database would you like to use?`,
            }),
            choices: [
                { value: 'postgresql', name: 'PostgreSQL' },
                { value: 'mysql', name: 'MySQL' },
                { value: 'mariadb', name: 'MariaDB' },
                { value: 'oracle', name: 'Oracle' },
                { value: 'mssql', name: 'Microsoft SQL Server' },
            ],
            scope: 'storage',
        },
        devDatabaseType: {
            ...springBootCommand.configs.devDatabaseType,
            cli: {
                type: String,
            },
            prompt: gen => ({
                when: answers => (answers.databaseType ?? gen.jhipsterConfigWithDefaults.databaseType) === 'sql',
                type: 'list',
                default: gen.jhipsterConfigWithDefaults.prodDatabaseType,
                message: `Which ${chalk.yellow('*development*')} database would you like to use?`,
                choices: answers => [
                    { value: 'h2Disk', name: 'H2 with disk-based persistence' },
                    { value: 'h2Memory', name: 'H2 with in-memory persistence' },
                    {
                        value: answers.prodDatabaseType ?? gen.jhipsterConfigWithDefaults.prodDatabaseType,
                        name: `Same as production (${answers.prodDatabaseType ?? gen.jhipsterConfigWithDefaults.prodDatabaseType})`,
                    },
                ],
            }),
            scope: 'storage',
        },
        cacheProvider: {
            ...springBootCommand.configs.cacheProvider,
            description: 'Cache provider',
            cli: {
                type: String,
            },
            prompt: {
                type: 'list',
                message: 'Do you want to use the Quarkus cache abstraction?',
            },
            choices: [
                { value: 'caffeine', name: 'Yes, with the Caffeine implementation (local cache, for a single node)' },
                { value: 'redis', name: 'Yes, with the Redis implementation - Warning, this will disable the Hibernate 2nd level cache!' },
                { value: 'no', name: 'No' },
            ],
            scope: 'storage',
        },
        enableHibernateCache: {
            ...springBootCommand.configs.enableHibernateCache,
            description: 'Enable hibernate cache',
            cli: {
                type: Boolean,
            },
            prompt: gen => ({
                when: answers =>
                    (answers.databaseType ?? gen.jhipsterConfigWithDefaults.databaseType) === 'sql' &&
                    !['redis'].includes(answers.cacheProvider ?? gen.jhipsterConfigWithDefaults.cacheProvider),
                type: 'confirm',
                message: 'Do you want to use Hibernate 2nd level cache?',
                default: true,
            }),
            scope: 'storage',
        },
    },
    // The entity options of the JDL (service, search, filter) a Quarkus application takes.
    entity: springBootCommand.entity,
    // The commands whose options the generator loads, the ones of the generators it depends on: without them the JDL
    // does not know their options (buildTool, packageName, filter).
    import: ['java', 'liquibase', 'docker', 'jhipster:spring-boot:data-relational'],
});
