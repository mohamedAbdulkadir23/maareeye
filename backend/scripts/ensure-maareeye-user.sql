set serveroutput on
alter session set container = ORCLPDB;

declare
  user_count number;
begin
  select count(*) into user_count from dba_users where username = 'MAAREEYE';

  if user_count = 0 then
    execute immediate 'create user maareeye identified by changeme';
    dbms_output.put_line('Created user MAAREEYE.');
  else
    execute immediate 'alter user maareeye identified by changeme account unlock';
    dbms_output.put_line('Updated password and unlocked user MAAREEYE.');
  end if;
end;
/

grant create session, create table, create sequence, create trigger, create view, create procedure to maareeye;
alter user maareeye quota unlimited on users;
exit
