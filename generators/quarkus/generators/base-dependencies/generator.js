import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';
import { getPomVersionProperties } from 'generator-jhipster/generators/java-simple-application/generators/maven/support';

const QUARKUS_PLATFORM_GROUP_ID = 'io.quarkus.platform';
const QUARKUS_PLATFORM_ARTIFACT_ID = 'quarkus-bom';

const JDBC_DRIVERS = {
    mariadb: 'quarkus-jdbc-mariadb',
    mssql: 'quarkus-jdbc-mssql',
    oracle: 'quarkus-jdbc-oracle',
    mysql: 'quarkus-jdbc-mysql',
    postgresql: 'quarkus-jdbc-postgresql',
};

const quarkus = artifactId => ({ groupId: 'io.quarkus', artifactId });

/**
 * The build of a Quarkus application, for Maven and Gradle, through the source API of JHipster:
 * the Quarkus platform and its plugin, the extensions and libraries of each configuration, and what the tests need.
 */
export default class extends BaseApplicationGenerator {
    async beforeQueue() {
        await this.dependsOnBootstrap('java-simple-application');
        await this.dependsOnJHipster('jhipster:java-simple-application:build-tool');
    }

    get [BaseApplicationGenerator.PREPARING]() {
        return this.asPreparingTaskGroup({
            loadDependencies({ application }) {
                this.loadJavaDependenciesFromGradleCatalog(
                    application.javaDependencies,
                    this.templatePath('../../../resources/gradle/libs.versions.toml'),
                );
                // The versions of the Maven plugins the Quarkus build adds
                const pomFile = this.readTemplate(this.templatePath('../../../resources/pom.xml'))?.toString();
                Object.assign(application.javaDependencies, this.prepareDependencies(getPomVersionProperties(pomFile), 'java'));
            },
        });
    }

    get [BaseApplicationGenerator.POST_PREPARING]() {
        return this.asPostPreparingTaskGroup({
            /**
             * The project, its properties and its profiles: before the generators of JHipster add their plugins to the
             * profiles (webapp, prod) when writing, a profile added later replacing the one with the same id.
             */
            mavenProject({ application, source }) {
                if (!application.buildToolMaven) return;
                const { javaDependencies, javaVersion, packageName, dasherizedBaseName, humanizedBaseName, skipClient } = application;
                source.mergeMavenPomContent({
                    project: {
                        groupId: packageName,
                        artifactId: dasherizedBaseName,
                        version: '1.0.0-SNAPSHOT',
                        packaging: 'jar',
                        name: humanizedBaseName,
                        build: { defaultGoal: 'compile quarkus:dev' },
                    },
                });
                source.addMavenDefinition({
                    profiles: [
                        {
                            id: 'dev',
                            content: `
                <activation>
                    <activeByDefault>true</activeByDefault>
                </activation>
                <properties>
                    <quarkus.profile>dev</quarkus.profile>
                </properties>`,
                        },
                        {
                            // -Dnative builds the native image of the prod profile
                            id: 'prod',
                            content: `
                <activation>
                    <property>
                        <name>native</name>
                    </property>
                </activation>
                <properties>
                    <quarkus.profile>prod</quarkus.profile>
                </properties>`,
                        },
                        {
                            id: 'native',
                            content: `
                <activation>
                    <property>
                        <name>native</name>
                    </property>
                </activation>
                <properties>
                    <skipITs>false</skipITs>
                    <quarkus.native.enabled>true</quarkus.native.enabled>
                </properties>`,
                        },
                        ...(skipClient
                            ? []
                            : [
                                  {
                                      id: 'webapp',
                                      content: `
                <activation>
                    <activeByDefault>true</activeByDefault>
                </activation>
                <properties>
                    <quarkus.profile>dev</quarkus.profile>
                </properties>`,
                                  },
                              ]),
                    ],
                    properties: [
                        { property: 'quarkus.platform.group-id', value: QUARKUS_PLATFORM_GROUP_ID },
                        { property: 'quarkus.platform.artifact-id', value: QUARKUS_PLATFORM_ARTIFACT_ID },
                        { property: 'quarkus.platform.version', value: javaDependencies['quarkus-bom'] },
                        { property: 'skipITs', value: 'true' },
                        // The code is not modernized yet: the violations are reported, without failing the build
                        { property: 'modernizer.failOnViolations', value: 'false' },
                        { property: 'maven.version', value: '3.9.4' },
                        { property: 'java.version', value: javaVersion },
                        { property: 'project.build.sourceEncoding', value: 'UTF-8' },
                        { property: 'project.reporting.outputEncoding', value: 'UTF-8' },
                        { property: 'maven.build.timestamp.format', value: 'yyyyMMddHHmmss' },
                        { property: 'maven.compiler.source', value: '${java.version}' },
                        { property: 'maven.compiler.target', value: '${java.version}' },
                        { property: 'maven.compiler.release', value: '${java.version}' },
                        { property: 'maven-compiler-plugin.version', value: javaDependencies['maven-compiler-plugin'] },
                        { property: 'maven-javadoc-plugin.version', value: javaDependencies['maven-javadoc-plugin'] },
                        { property: 'maven-enforcer-plugin.version', value: javaDependencies['maven-enforcer-plugin'] },
                        { property: 'maven-surefire-plugin.version', value: javaDependencies['maven-surefire-plugin'] },
                    ],
                    dependencyManagement: [
                        {
                            groupId: '${quarkus.platform.group-id}',
                            artifactId: '${quarkus.platform.artifact-id}',
                            version: '${quarkus.platform.version}',
                            type: 'pom',
                            scope: 'import',
                        },
                    ],
                    // Before the annotation processors, which go to the configuration of maven-compiler-plugin
                    pluginManagement: [
                        {
                            groupId: 'org.apache.maven.plugins',
                            artifactId: 'maven-compiler-plugin',
                            version: '${maven-compiler-plugin.version}',
                            additionalContent: `
                <configuration>
                    <compilerArgs>
                        <arg>-parameters</arg>
                    </compilerArgs>
                </configuration>`,
                        },
                    ],
                });
            },
        });
    }

    get [BaseApplicationGenerator.POST_WRITING]() {
        return this.asPostWritingTaskGroup({
            quarkusMaven({ application, source }) {
                if (!application.buildToolMaven) return;
                // The schema of the pom by https: the checkstyle of the build refuses an http URL
                this.editFile('pom.xml', content =>
                    content.replace('http://maven.apache.org/xsd/maven-4.0.0.xsd', 'https://maven.apache.org/xsd/maven-4.0.0.xsd'),
                );
                const { javaDependencies } = application;
                source.addMavenDefinition({
                    properties: [{ property: 'git-commit-id-plugin.version', value: javaDependencies['git-commit-id-plugin'] }],
                    pluginManagement: [
                        {
                            groupId: 'org.apache.maven.plugins',
                            artifactId: 'maven-javadoc-plugin',
                            version: '${maven-javadoc-plugin.version}',
                        },
                        {
                            groupId: 'org.apache.maven.plugins',
                            artifactId: 'maven-enforcer-plugin',
                            version: '${maven-enforcer-plugin.version}',
                            additionalContent: `
                <executions>
                    <execution>
                        <id>enforce-versions</id>
                        <goals>
                            <goal>enforce</goal>
                        </goals>
                    </execution>
                    <execution>
                        <id>enforce-dependencyConvergence</id>
                        <goals>
                            <goal>enforce</goal>
                        </goals>
                        <configuration>
                            <rules>
                                <DependencyConvergence />
                            </rules>
                            <fail>false</fail>
                        </configuration>
                    </execution>
                </executions>
                <configuration>
                    <rules>
                        <requireMavenVersion>
                            <message>You are running an older version of Maven. JHipster Quarkus requires at least Maven \${maven.version}</message>
                            <version>[\${maven.version},)</version>
                        </requireMavenVersion>
                        <requireJavaVersion>
                            <message>You are running an incompatible version of Java. JHipster Quarkus supports JDK \${java.version} or newer.</message>
                            <version>[\${java.version},)</version>
                        </requireJavaVersion>
                    </rules>
                </configuration>`,
                        },
                        {
                            groupId: 'org.apache.maven.plugins',
                            artifactId: 'maven-surefire-plugin',
                            version: '${maven-surefire-plugin.version}',
                            additionalContent: `
                <configuration>
                    <systemPropertyVariables>
                        <java.util.logging.manager>org.jboss.logmanager.LogManager</java.util.logging.manager>
                        <maven.home>\${maven.home}</maven.home>
                        <!-- The main class sets it when the application starts: the request firewall reads every URI -->
                        <vertx.disableURIValidation>true</vertx.disableURIValidation>
                    </systemPropertyVariables>
                </configuration>`,
                        },
                        {
                            groupId: 'org.apache.maven.plugins',
                            artifactId: 'maven-failsafe-plugin',
                            version: '${maven-surefire-plugin.version}',
                            additionalContent: `
                <executions>
                    <execution>
                        <goals>
                            <goal>integration-test</goal>
                            <goal>verify</goal>
                        </goals>
                        <configuration>
                            <systemPropertyVariables>
                                <native.image.path>\${project.build.directory}/\${project.build.finalName}-runner</native.image.path>
                                <java.util.logging.manager>org.jboss.logmanager.LogManager</java.util.logging.manager>
                                <maven.home>\${maven.home}</maven.home>
                                <quarkus.test.profile>integration</quarkus.test.profile>
                            </systemPropertyVariables>
                        </configuration>
                    </execution>
                </executions>`,
                        },
                        {
                            groupId: '${quarkus.platform.group-id}',
                            artifactId: 'quarkus-maven-plugin',
                            version: '${quarkus.platform.version}',
                            additionalContent: `
                <extensions>true</extensions>
                <executions>
                    <execution>
                        <goals>
                            <goal>build</goal>
                            <goal>generate-code</goal>
                            <goal>generate-code-tests</goal>
                        </goals>
                    </execution>
                </executions>`,
                        },
                        {
                            inProfile: 'prod',
                            groupId: 'pl.project13.maven',
                            artifactId: 'git-commit-id-plugin',
                            version: '${git-commit-id-plugin.version}',
                            additionalContent: `
                <executions>
                    <execution>
                        <goals>
                            <goal>revision</goal>
                        </goals>
                    </execution>
                </executions>
                <configuration>
                    <failOnNoGitDirectory>false</failOnNoGitDirectory>
                    <failOnUnableToExtractRepoInfo>false</failOnUnableToExtractRepoInfo>
                    <generateGitPropertiesFile>true</generateGitPropertiesFile>
                    <includeOnlyProperties>
                        <includeOnlyProperty>^git.commit.id.abbrev$</includeOnlyProperty>
                        <includeOnlyProperty>^git.commit.id.describe$</includeOnlyProperty>
                        <includeOnlyProperty>^git.branch$</includeOnlyProperty>
                    </includeOnlyProperties>
                </configuration>`,
                        },
                    ],
                    plugins: [
                        { groupId: 'org.apache.maven.plugins', artifactId: 'maven-compiler-plugin' },
                        { groupId: 'org.apache.maven.plugins', artifactId: 'maven-javadoc-plugin' },
                        { groupId: 'org.apache.maven.plugins', artifactId: 'maven-enforcer-plugin' },
                        { groupId: 'org.apache.maven.plugins', artifactId: 'maven-failsafe-plugin' },
                        { groupId: 'org.apache.maven.plugins', artifactId: 'maven-surefire-plugin' },
                        { groupId: '${quarkus.platform.group-id}', artifactId: 'quarkus-maven-plugin' },
                        { inProfile: 'prod', groupId: 'pl.project13.maven', artifactId: 'git-commit-id-plugin' },
                    ],
                });
            },
            quarkusGradle({ application, source }) {
                if (!application.buildToolGradle) return;
                const { javaDependencies } = application;
                // The properties the Quarkus Gradle tooling reads, the platform and its plugin
                source.addGradleProperty({ property: 'quarkusPluginVersion', value: javaDependencies['quarkus-bom'] });
                source.addGradleProperty({ property: 'quarkusPlatformGroupId', value: QUARKUS_PLATFORM_GROUP_ID });
                source.addGradleProperty({ property: 'quarkusPlatformArtifactId', value: QUARKUS_PLATFORM_ARTIFACT_ID });
                source.addGradleProperty({ property: 'quarkusPlatformVersion', value: javaDependencies['quarkus-bom'] });
                source.addGradlePluginManagement({ id: 'io.quarkus', version: '${quarkusPluginVersion}' });
                // Right after the java plugin: applied after the eclipse plugin, which realizes the configurations it registers
                // lazily, the Quarkus plugin fails, and the source API only adds a plugin at the end of the block
                this.editFile('build.gradle', content =>
                    content.includes('id "io.quarkus"')
                        ? content
                        : content.replace(/^( *)id "java"\n/m, '$1id "java"\n$1id "io.quarkus"\n'),
                );
                source.addGradleDependency({
                    groupId: '${quarkusPlatformGroupId}',
                    artifactId: '${quarkusPlatformArtifactId}',
                    version: '${quarkusPlatformVersion}',
                    scope: 'implementation platform',
                });
                source.addGradleDependencyCatalogPlugins([
                    {
                        pluginName: 'gradle-git-properties',
                        id: 'com.gorylenko.gradle-git-properties',
                        version: javaDependencies['gradle-git-properties'],
                        addToBuild: true,
                    },
                    ...(application.databaseTypeSql
                        ? [{ pluginName: 'liquibase', id: 'org.liquibase.gradle', version: javaDependencies.liquibase, addToBuild: true }]
                        : []),
                ]);
                source.applyFromGradle({ script: 'gradle/quarkus.gradle' });
                source.applyFromGradle({ script: 'gradle/docker.gradle' });
                source.addGradleDependencies([
                    // The image of the application is built by the Quarkus container image extension
                    { ...quarkus('quarkus-container-image-jib'), scope: 'implementation' },
                    ...(application.databaseTypeSql
                        ? databaseDrivers(application).map(artifactId => ({ ...quarkus(artifactId), scope: 'liquibaseRuntime' }))
                        : []),
                ]);
            },
            quarkusDependencies({ application, source }) {
                const { javaDependencies } = application;
                const {
                    authenticationTypeJwt,
                    authenticationTypeOauth2,
                    authenticationTypeSession,
                    cacheProvider,
                    databaseTypeMongodb,
                    databaseTypeSql,
                    devDatabaseType,
                    prodDatabaseType,
                    skipUserManagement,
                } = application;
                source.addJavaDefinitions(
                    {
                        versions: [
                            { name: 'mapstruct', version: javaDependencies.mapstruct },
                            { name: 'archunit', version: javaDependencies.archunit },
                        ],
                        dependencies: [
                            quarkus('quarkus-arc'),
                            quarkus('quarkus-rest'),
                            quarkus('quarkus-rest-jackson'),
                            quarkus('quarkus-mailer'),
                            quarkus('quarkus-hibernate-validator'),
                            quarkus('quarkus-micrometer'),
                            quarkus('quarkus-micrometer-registry-prometheus'),
                            quarkus('quarkus-smallrye-health'),
                            quarkus('quarkus-smallrye-openapi'),
                            { groupId: 'io.swagger', artifactId: 'swagger-annotations', version: javaDependencies['swagger-annotations'] },
                            { groupId: 'org.mapstruct', artifactId: 'mapstruct', versionRef: 'mapstruct' },
                            {
                                groupId: 'org.mapstruct',
                                artifactId: 'mapstruct-processor',
                                versionRef: 'mapstruct',
                                scope: 'annotationProcessor',
                            },
                            // Test
                            { ...quarkus('quarkus-junit'), scope: 'test' },
                            { ...quarkus('quarkus-junit-mockito'), scope: 'test' },
                            { groupId: 'io.rest-assured', artifactId: 'rest-assured', scope: 'test' },
                            {
                                groupId: 'org.assertj',
                                artifactId: 'assertj-core',
                                version: javaDependencies['assertj-core'],
                                scope: 'test',
                            },
                            { groupId: 'com.tngtech.archunit', artifactId: 'archunit-junit5', versionRef: 'archunit', scope: 'test' },
                            {
                                groupId: 'com.tngtech.archunit',
                                artifactId: 'archunit-junit5-engine',
                                versionRef: 'archunit',
                                scope: 'testRuntimeOnly',
                            },
                        ],
                    },
                    {
                        condition: databaseTypeSql,
                        dependencies: [
                            quarkus('quarkus-hibernate-orm-panache'),
                            quarkus('quarkus-liquibase'),
                            // Writes a relationship that is not loaded as null, and a loaded one through its proxy
                            { groupId: 'tools.jackson.datatype', artifactId: 'jackson-datatype-hibernate7' },
                            ...databaseDrivers(application).map(quarkus),
                        ],
                    },
                    {
                        // The tests run on H2 when the database of production is not the one of development
                        condition: databaseTypeSql && prodDatabaseType !== devDatabaseType,
                        dependencies: [{ ...quarkus('quarkus-jdbc-h2'), scope: 'test' }],
                    },
                    {
                        condition: databaseTypeMongodb,
                        dependencies: [
                            {
                                groupId: 'io.mongock',
                                artifactId: 'mongock-bom',
                                version: javaDependencies['mongock-bom'],
                                type: 'pom',
                                scope: 'import',
                            },
                            quarkus('quarkus-mongodb-panache'),
                            { groupId: 'io.mongock', artifactId: 'mongock-standalone' },
                            { groupId: 'io.mongock', artifactId: 'mongodb-sync-v4-driver' },
                            { groupId: 'org.apache.commons', artifactId: 'commons-vfs2', version: javaDependencies['commons-vfs2'] },
                            { groupId: 'org.jboss', artifactId: 'jboss-vfs', version: javaDependencies['jboss-vfs'] },
                            { groupId: 'org.graalvm.nativeimage', artifactId: 'svm', version: javaDependencies.graal, scope: 'provided' },
                        ],
                    },
                    {
                        condition: databaseTypeMongodb || !skipUserManagement,
                        dependencies: [{ groupId: 'org.apache.commons', artifactId: 'commons-lang3' }],
                    },
                    {
                        condition: authenticationTypeJwt && databaseTypeSql,
                        dependencies: [quarkus('quarkus-elytron-security-jdbc')],
                    },
                    {
                        // The passwords, and the security of the session's own authentication
                        condition: (authenticationTypeJwt && databaseTypeMongodb) || authenticationTypeOauth2 || authenticationTypeSession,
                        dependencies: [quarkus('quarkus-elytron-security')],
                    },
                    {
                        condition: authenticationTypeJwt,
                        dependencies: [quarkus('quarkus-smallrye-jwt')],
                    },
                    {
                        // The users of the configuration, without user management
                        condition: application.generateInMemoryUserCredentials,
                        dependencies: [quarkus('quarkus-elytron-security-properties-file')],
                    },
                    {
                        condition: authenticationTypeOauth2,
                        dependencies: [
                            quarkus('quarkus-oidc'),
                            {
                                groupId: 'com.github.tomakehurst',
                                artifactId: 'wiremock-jre8',
                                version: javaDependencies.wiremock,
                                scope: 'test',
                            },
                            {
                                groupId: 'com.github.dasniko',
                                artifactId: 'testcontainers-keycloak',
                                version: javaDependencies['testcontainers-keycloak'],
                                scope: 'test',
                            },
                        ],
                    },
                    {
                        condition: !authenticationTypeOauth2,
                        dependencies: [{ groupId: 'org.testcontainers', artifactId: 'testcontainers', scope: 'test' }],
                    },
                    {
                        // The coverage of the classes Quarkus loads in its tests: with it, the agent of the jacoco-maven-plugin
                        // reports more lines covered, though the report of quarkus-jacoco itself times out waiting for its data
                        condition: application.buildToolMaven,
                        dependencies: [{ ...quarkus('quarkus-jacoco'), scope: 'test' }],
                    },
                    {
                        condition: cacheProvider === 'caffeine',
                        dependencies: [quarkus('quarkus-cache')],
                    },
                    {
                        condition: cacheProvider === 'redis',
                        dependencies: [quarkus('quarkus-redis-client')],
                    },
                );
                if (['h2Disk', 'h2Memory'].includes(devDatabaseType)) {
                    // In development only: a native image fails with H2 as a dependency
                    source.addJavaDependencies([quarkus('quarkus-jdbc-h2')], { dev: true });
                }
            },
        });
    }
}

/** The Quarkus JDBC drivers of the databases of production and of development (H2 apart). */
function databaseDrivers({ prodDatabaseType, devDatabaseType }) {
    return [...new Set([prodDatabaseType, devDatabaseType])].map(database => JDBC_DRIVERS[database]).filter(Boolean);
}
