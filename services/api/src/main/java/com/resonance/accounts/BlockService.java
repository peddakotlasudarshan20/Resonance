package com.resonance.accounts;

import com.resonance.accounts.ProfileDtos.Named;
import com.resonance.common.ApiException;
import com.resonance.common.Time;
import com.resonance.security.Access;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BlockService {
    private final Access access;
    private final JdbcClient db;
    private final Time time;

    public BlockService(Access access, JdbcClient db, Time time) {
        this.access = access;
        this.db = db;
        this.time = time;
    }

    @Transactional(readOnly = true)
    public List<Named> list() {
        return db.sql("select u.id, u.display_name as name from user_block b join app_user u on u.id = b.blocked_id where b.user_id = ? order by u.display_name limit 500")
                .param(access.member().id()).query(Named.class).list();
    }

    @Transactional
    public void block(UUID userId) {
        var me = access.member();
        if (me.id().equals(userId)) throw ApiException.invalid("SELF", "You cannot block yourself.");
        int n = db.sql("insert into user_block select ?, id, ? from app_user where id = ? on conflict do nothing").params(me.id(), time.now(), userId).update();
        if (n == 0 && db.sql("select 1 from user_block where user_id = ? and blocked_id = ?").params(me.id(), userId).query().listOfRows().isEmpty()) {
            throw ApiException.notFound("That member");
        }
    }

    @Transactional
    public void unblock(UUID userId) {
        db.sql("delete from user_block where user_id = ? and blocked_id = ?").params(access.member().id(), userId).update();
    }
}
