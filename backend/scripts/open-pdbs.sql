set pagesize 200
select name, open_mode from v$database;
show pdbs;
alter pluggable database all open;
alter pluggable database all save state;
show pdbs;
exit
