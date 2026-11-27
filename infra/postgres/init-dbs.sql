-- Stop immediately if any statement fails.
\set ON_ERROR_STOP on

-- 1. Create a separate login for each service.
-- These roles are not administrators.
CREATE ROLE business_user LOGIN PASSWORD 'business_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE catalog_user LOGIN PASSWORD 'catalog_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE order_user LOGIN PASSWORD 'order_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE payment_user LOGIN PASSWORD 'payment_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE kitchen_user LOGIN PASSWORD 'kitchen_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE notification_user LOGIN PASSWORD 'notification_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

CREATE ROLE keycloak_user LOGIN PASSWORD 'keycloak_password'
    NOSUPERUSER NOCREATEDB NOCREATEROLE;

-- 2. Create each database with its corresponding owner.
CREATE DATABASE businesses OWNER business_user;
CREATE DATABASE catalogs OWNER catalog_user;
CREATE DATABASE orders OWNER order_user;
CREATE DATABASE kitchens OWNER kitchen_user;
CREATE DATABASE payments OWNER payment_user;
CREATE DATABASE notifications OWNER notification_user;
CREATE DATABASE keycloaks OWNER keycloak_user;

-- 3. Remove default access granted to everyone.
REVOKE ALL ON DATABASE businesses FROM PUBLIC;
REVOKE ALL ON DATABASE catalogs FROM PUBLIC;
REVOKE ALL ON DATABASE orders FROM PUBLIC;
REVOKE ALL ON DATABASE kitchens FROM PUBLIC;
REVOKE ALL ON DATABASE payments FROM PUBLIC;
REVOKE ALL ON DATABASE notifications FROM PUBLIC;
REVOKE ALL ON DATABASE keycloaks FROM PUBLIC;

-- 4. Explicitly allow each service to connect to its database.
GRANT CONNECT ON DATABASE businesses TO business_user;
GRANT CONNECT ON DATABASE catalogs TO catalog_user;
GRANT CONNECT ON DATABASE orders TO order_user;
GRANT CONNECT ON DATABASE kitchens TO kitchen_user;
GRANT CONNECT ON DATABASE payments TO payment_user;
GRANT CONNECT ON DATABASE notifications TO notification_user;
GRANT CONNECT ON DATABASE keycloaks TO keycloak_user;
